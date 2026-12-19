import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { createClient } from "@supabase/supabase-js";
import AuthLayout from "./AuthLayout";

async function verifyEmail(search, hash) {
  const params = new URLSearchParams(search);
  const fragment = new URLSearchParams(hash.slice(1));
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const accessToken = fragment.get("access_token");
  const invalid = "This verification link is missing or expired. Request a new link and try again.";
  if (!accessToken && !(tokenHash && ["signup", "email"].includes(type))) return invalid;

  // The email link can contain either a one-time hash or a confirmed session.
  // Keep the callback separate from the application's password login.
  const supabase = createClient(
    import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY,
    { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } }
  );
  const { data, error } = accessToken
    ? await supabase.auth.getUser(accessToken)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  return !error && data.user?.email_confirmed_at ? null : invalid;
}

export default function VerifyEmail() {
  const { search, hash } = useLocation();
  const navigate = useNavigate();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("");
  const verification = useRef(null);

  useEffect(() => {
    let active = true;
    let timer;
    // Strict Mode replays effects. A single-use token must only be sent once.
    verification.current ??= verifyEmail(search, hash).catch(() => "Could not reach the verification service. Please retry.");
    verification.current.then(error => {
      if (!active) return;
      window.history.replaceState(window.history.state, "", "/verify-email");
      if (error) {
        setStatus("error");
        setMessage(error);
      } else {
        setStatus("success");
        timer = setTimeout(() => navigate("/login", { replace: true, state: { verified: true } }), 2000);
      }
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, hash, navigate]);

  const titles = { verifying: "Verifying your email…", success: "Email verified", error: "Verification failed" };
  return <AuthLayout title={titles[status]} description={message || (status === "success" ? "Returning to sign in…" : "Please wait while we check your link.")}>
    {status === "error" && <button className="btn btn-primary" onClick={() => navigate("/login")}>Back to sign in</button>}
  </AuthLayout>;
}
