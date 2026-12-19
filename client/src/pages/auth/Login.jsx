import { useState } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { login } from "../../api/auth";
import useAuthStore from "../../store/authStore";
import AuthLayout from "./AuthLayout";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const justVerified = location.state?.verified || false;
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await login({ ...formData, email: formData.email.trim() });
      const { token, user } = res.data?.data || {};
      if (!token || !["PATIENT", "DOCTOR"].includes(user?.role)) {
        setError("Your MediCare profile could not be loaded. Please contact support.");
        return;
      }
      setAuth(token, user);
      if (user.role === "DOCTOR") navigate("/doctor/dashboard");
      else navigate("/patient/dashboard");
    } catch (err) {
      const message = err.response?.data?.message;
      if (err.response?.data?.code === "email_not_confirmed") {
        navigate("/verify-email-pending", { state: { email: formData.email.trim() } });
        return;
      }
      setError(message || (!err.response || err.response.status >= 500
        ? "Cannot reach the MediCare server. Check that the API is running and try again."
        : "Sign-in failed. Please check your details and try again."));
    } finally {
      setLoading(false);
    }
  };

  return <AuthLayout title="Welcome back" description="Sign in to your MediCare account.">
    {justVerified && <p className="notice" role="status">Email verified. You can now sign in.</p>}
    {error && <p className="notice" role="alert">{error}</p>}
    <form onSubmit={handleSubmit}>
      <label>Email address
        <input className="form-input" name="email" type="email" autoComplete="email" required
          value={formData.email} onChange={handleChange} placeholder="you@example.com" />
      </label>
      <label>Password
        <input className="form-input" name="password" type="password" autoComplete="current-password" required
          value={formData.password} onChange={handleChange} placeholder="Enter your password" />
      </label>
      <Link className="pass-link" to="/forgot-password" state={{ email: formData.email.trim() }}>Forgot password?</Link>
      <button className="btn btn-primary" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</button>
    </form>
    <p className="auth-foot">Don’t have an account? <Link to="/signup">Sign up</Link></p>
  </AuthLayout>;
}
