import { useState } from "react";
import { Pencil } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import useAuthStore from "../../store/authStore";
import { updateMyProfile } from "../../api/patients";

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatBloodGroup(bg) {
  if (!bg) return "—";
  return bg.replace("_POS", " +ve").replace("_NEG", " -ve");
}

export default function Profile() {
  const { user, updateUser } = useAuthStore();

  const patient = user?.patient || {};
  const email = user?.email || "";

  const [editing, setEditing] = useState(false);
  const [emailVal, setEmailVal] = useState(email);
  const [phoneVal, setPhoneVal] = useState(patient.phone || "");
  const [addressVal, setAddressVal] = useState(patient.address || "");
  const [bloodGroupVal, setBloodGroupVal] = useState(patient.bloodGroup || "");
  const [emergencyVal, setEmergencyVal] = useState(patient.emergencyContact || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleEdit = () => {
    setEmailVal(user?.email || "");
    setPhoneVal(patient.phone || "");
    setAddressVal(patient.address || "");
    setBloodGroupVal(patient.bloodGroup || "");
    setEmergencyVal(patient.emergencyContact || "");
    setError("");
    setSuccess(false);
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
    setError("");
  };

  const handleSave = async () => {
    setError("");
    if (!emailVal.trim()) return setError("Email cannot be empty.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal))
      return setError("Please enter a valid email address.");
    if (phoneVal && !/^\+?[\d\s-]{7,15}$/.test(phoneVal))
      return setError("Please enter a valid phone number.");

    setSaving(true);
    try {
      const res = await updateMyProfile({
        email: emailVal.trim(),
        phone: phoneVal.trim(),
        address: addressVal.trim(),
        bloodGroup: bloodGroupVal || undefined,
        emergencyContact: emergencyVal.trim(),
      });
      const updatedUser = res.data.data;
      updateUser(updatedUser);
      setSuccess(true);
      setEditing(false);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      setError(
        err?.response?.data?.message || "Failed to update profile. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    ["Email address", email, emailVal, setEmailVal, "email"],
    ["Phone number", patient.phone, phoneVal, setPhoneVal, "tel"],
    ["Blood group", formatBloodGroup(patient.bloodGroup), bloodGroupVal, setBloodGroupVal, "select"],
    ["Address", patient.address, addressVal, setAddressVal, "text"],
    ["Emergency contact", patient.emergencyContact, emergencyVal, setEmergencyVal, "text"],
  ];
  const joined = user.createdAt || patient.createdAt;
  return <PageWrapper title="My profile" subtitle="Manage your personal and contact details">
    <div className="profile-grid">
      <section className="card identity">
        <span className="avatar avatar-lg">{patient.name?.split(" ").map(n=>n[0]).slice(0,2).join("")}</span>
        <h2>{patient.name || "Patient"}</h2><small>Patient</small>
        <dl>
          <div><dt>Member since</dt><dd>{joined ? new Date(joined).getFullYear() : "—"}</dd></div>
          <div><dt>Account ID</dt><dd>#{user.id?.slice(0,8).toUpperCase()}</dd></div>
          <div><dt>Date of birth</dt><dd>{formatDate(patient.dob)}</dd></div>
          <div><dt>Gender</dt><dd>{patient.gender?.[0]+patient.gender?.slice(1).toLowerCase() || "—"}</dd></div>
        </dl>
      </section>
      <section className="card">
        <div className="panel-head"><h2>Personal information</h2>
          {!editing && <button className="btn btn-outline" onClick={handleEdit}><Pencil size={15}/>Edit</button>}
        </div>
        {success && <p className="notice" role="status">Profile updated.</p>}
        {error && <p className="notice" role="alert">{error}</p>}
        {!editing ? <dl className="info-list">
          {fields.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}
        </dl> : <form className="info-list" onSubmit={e => { e.preventDefault(); handleSave(); }}>
          {fields.map(([label,,value,set,type])=><label key={label}>{label}
            {type === "select" ? <select className="form-input" value={value} onChange={e=>set(e.target.value)}>
              <option value="">Select blood group</option>
              {["A_POS","A_NEG","B_POS","B_NEG","AB_POS","AB_NEG","O_POS","O_NEG"].map(bg=><option key={bg} value={bg}>{formatBloodGroup(bg)}</option>)}
            </select> : <input className="form-input" type={type} value={value} onChange={e=>set(e.target.value)} />}
          </label>)}
          <div className="actions">
            <button type="button" className="btn btn-outline" disabled={saving} onClick={handleCancel}>Cancel</button>
            <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
          </div>
        </form>}
      </section>
    </div>
  </PageWrapper>;
}
