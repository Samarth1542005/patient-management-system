import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import { createClient } from "@supabase/supabase-js";
import useAuthStore from "../../store/authStore";

// Only the PKCE verifier needs to survive opening the email in another tab.
// Keep the temporary recovery session in memory, separate from MediCare login.
function recoveryClient() {
  const memory = new Map();
  const storage = {
    getItem: key => key.endsWith("-code-verifier") ? localStorage.getItem(key) : memory.get(key) ?? null,
    setItem: (key, value) => {
      if (key.endsWith("-code-verifier")) localStorage.setItem(key, value);
      else memory.set(key, value);
    },
    removeItem: key => {
      if (key.endsWith("-code-verifier")) localStorage.removeItem(key);
      else memory.delete(key);
    },
  };
  return createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
    auth: {
      storage, storageKey: "medicare-recovery", flowType: "pkce",
      autoRefreshToken: false, detectSessionInUrl: false,
    },
  }).auth;
}

export default function PasswordRecovery({ resetting = false }) {
  const { state, search } = useLocation();
  const [stage, setStage] = useState(resetting ? "checking" : "request");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const auth = useRef(null);
  const exchange = useRef(null);

  useEffect(() => {
    if (!resetting) return;
    let active = true;
    const code = new URLSearchParams(search).get("code");
    window.history.replaceState(window.history.state, "", "/reset-password");
    async function verifyRecoveryLink() {
      if (!code) return false;
      auth.current = recoveryClient();
      const { data, error } = await auth.current.exchangeCodeForSession(code);
      return !error && !!data?.session && data.redirectType === "PASSWORD_RECOVERY";
    }
    // Strict Mode may run the effect twice, but the code is single-use.
    exchange.current ??= verifyRecoveryLink().catch(() => false);
    exchange.current.then(valid => {
      if (active) setStage(valid ? "reset" : "invalid");
    });
    return () => { active = false; };
  }, [resetting, search]);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const fields = new FormData(event.currentTarget);
    try {
      if (stage === "request") {
        auth.current ??= recoveryClient();
        const { error } = await auth.current.resetPasswordForEmail(fields.get("email").trim(), {
          redirectTo: window.location.origin + "/reset-password",
        });
        if (error) {
          setError(error.status === 429 ? "Please wait before requesting another link." : "Could not request a reset link. Please try again.");
          return;
        }
        setStage("sent");
      } else if (stage === "reset") {
        const password = fields.get("password");
        if (password !== fields.get("confirm")) {
          setError("The passwords don’t match. Please enter them again.");
          return;
        }
        const { error } = await auth.current.updateUser({ password });
        if (error) {
          setError(error.message);
          return;
        }
        useAuthStore.getState().logout();
        setStage("done");
        await auth.current.signOut({ scope: "local" }).catch(() => {});
        auth.current = null;
      }
    } catch {
      setError("Could not reach the sign-in service. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const copy = {
    request: ["Forgot your password?", "Enter your MediCare email to request a secure reset link."],
    sent: ["Check your inbox", "If the account exists, open the newest reset link in this browser on this device. Check your spam folder too."],
    checking: ["Checking your link…", "Please wait while we verify the link."],
    invalid: ["This link couldn’t be verified", "Request a new link and open it in the same browser where you requested it."],
    reset: ["Choose a new password", "Use a unique password you haven’t shared anywhere."],
    done: ["Password updated", "Sign in with your new password."],
  };
  return (
    <AuthLayout title={copy[stage][0]} description={copy[stage][1]}>
        {(stage === "request" || stage === "reset") && (
          <form onSubmit={submit} style={{ display: "grid", gap: 16 }}>
            {stage === "request" ? (
              <label>Email address<input className="form-input" name="email" type="email" autoComplete="email" defaultValue={state?.email || ""} required /></label>
            ) : <>
              <label>New password<input className="form-input" name="password" type="password" autoComplete="new-password" required /></label>
              <label>Confirm password<input className="form-input" name="confirm" type="password" autoComplete="new-password" required /></label>
            </>}
            {error && <p role="alert" style={{ color: "var(--color-error)" }}>{error}</p>}
            <button className="btn btn-primary" disabled={busy}>{busy ? "Please wait…" : stage === "request" ? "Send reset link" : "Update password"}</button>
          </form>
        )}
        {stage === "invalid" && <Link to="/forgot-password" className="btn btn-primary">Request a new link</Link>}
        <Link style={{ textAlign: "center", color: "var(--color-primary-dark)" }} to="/login">Back to sign in</Link>
    </AuthLayout>
  );
}
