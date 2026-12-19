import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { signup } from "../../api/auth";
import AuthLayout from "./AuthLayout";

export default function Signup() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const [role, setRole] = useState(state?.role === "DOCTOR" ? "DOCTOR" : "PATIENT");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    dob: "",
    gender: "MALE",
    specialization: "",
    qualification: "",
    experience: "",
  });

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup({ ...formData, role });
      navigate("/verify-email-pending", { state: { email: formData.email } });
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  function field(name, label, type = "text", autoComplete) {
    return <label>{label}<input className="form-input" name={name} type={type} autoComplete={autoComplete}
      required value={formData[name]} onChange={handleChange} /></label>;
  }

  return <AuthLayout title="Create an account" description="Choose how you’ll use MediCare.">
    {error && <p className="notice" role="alert">{error}</p>}
    <form onSubmit={handleSubmit}>
      <fieldset><legend>Account type</legend><div className="roles">
        {["PATIENT","DOCTOR"].map(value => <button className="btn btn-outline" type="button" key={value}
          aria-pressed={role === value} onClick={() => setRole(value)}>{value === "DOCTOR" ? "Doctor" : "Patient"}</button>)}
      </div></fieldset>
      {field("name","Full name","text","name")}
      {field("email","Email address","email","email")}
      {field("password","Password","password","new-password")}
      {role === "PATIENT" ? <div className="field-pair">
        {field("dob","Date of birth","date","bday")}
        <label>Gender<select className="form-input" name="gender" value={formData.gender} onChange={handleChange}>
          <option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option>
        </select></label>
      </div> : <>
        {field("specialization","Specialization")}
        <div className="field-pair">{field("qualification","Qualification")}{field("experience","Years of experience","number")}</div>
      </>}
      <button className="btn btn-primary" disabled={loading}>{loading ? "Creating account…" : "Create account"}</button>
    </form>
    <p className="auth-foot">Already have an account? <Link to="/login">Sign in</Link></p>
  </AuthLayout>;
}
