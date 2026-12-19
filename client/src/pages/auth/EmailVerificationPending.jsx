import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import axiosInstance from "../../api/axiosInstance";

export default function EmailVerificationPending() {
  const navigate = useNavigate();
  const location = useLocation();
  const email = location.state?.email || "";

  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState("");

  const handleResend = async () => {
    if (!email) {
      setError("Email not found. Please sign up again.");
      return;
    }
    setResending(true);
    setError("");
    try {
      await axiosInstance.post("/auth/resend-verification", { email });
      setResent(true);
      setTimeout(() => setResent(false), 5000);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to resend. Try again.");
    } finally {
      setResending(false);
    }
  };

  return <AuthLayout title="Check your inbox" description={email
    ? "Open the verification link we sent to " + email + ". Check your spam folder too."
    : "Open the verification link in your email to finish setting up your account."}>
    {error && <p className="notice" role="alert">{error}</p>}
    {resent && <p className="notice" role="status">Verification email sent.</p>}
    {email && <button className="btn btn-primary" onClick={handleResend} disabled={resending}>{resending ? "Sending…" : "Resend verification email"}</button>}
    <button className="btn btn-outline" onClick={() => navigate("/login")}>Back to sign in</button>
  </AuthLayout>;
}
