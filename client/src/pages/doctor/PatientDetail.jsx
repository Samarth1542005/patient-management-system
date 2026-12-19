import Modal from "../../components/shared/Modal";
import MedicineList from "../../components/shared/MedicineList";
import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { User, Heart, Activity, FileText, Calendar } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getPatientHistory, addMedicalHistory, addVitalSigns } from "../../api/patients";
import { formatDate, formatAppointmentTime, formatDateTime, getStatusColor, getSeverityColor } from "../../lib/utils";

export default function PatientDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // Modal states
  const [showVitalsModal, setShowVitalsModal] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [vitalsForm, setVitalsForm] = useState({
    bloodPressure: "", heartRate: "", temperature: "", weight: "", height: "", oxygenSat: ""
  });
  const [historyForm, setHistoryForm] = useState({
    condition: "", severity: "MILD", diagnosedAt: "", notes: ""
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await getPatientHistory(id);
      setData(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAddVitals = async (e) => {
    e.preventDefault();
    try {
      await addVitalSigns(id, {
        ...vitalsForm,
        heartRate: Number(vitalsForm.heartRate),
        temperature: Number(vitalsForm.temperature),
        weight: Number(vitalsForm.weight),
        height: Number(vitalsForm.height),
        oxygenSat: Number(vitalsForm.oxygenSat),
      });
      setShowVitalsModal(false);
      setVitalsForm({ bloodPressure: "", heartRate: "", temperature: "", weight: "", height: "", oxygenSat: "" });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddHistory = async (e) => {
    e.preventDefault();
    try {
      await addMedicalHistory(id, historyForm);
      setShowHistoryModal(false);
      setHistoryForm({ condition: "", severity: "MILD", diagnosedAt: "", notes: "" });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const tabs = [
    { key: "overview", label: "Overview", icon: User },
    { key: "appointments", label: "Appointments", icon: Calendar },
    { key: "prescriptions", label: "Prescriptions", icon: FileText },
    { key: "history", label: "Medical History", icon: Heart },
    { key: "vitals", label: "Vital Signs", icon: Activity },
  ];

  if (loading) {
    return (
      <PageWrapper title="Patient details">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "16rem" }}>
          <div style={{
            width: "32px", height: "32px",
            border: "3px solid var(--color-primary)", borderTopColor: "transparent",
            borderRadius: "50%", animation: "spin 0.8s linear infinite",
          }} />
        </div>
      </PageWrapper>
    );
  }

  if (!data) return <PageWrapper title="Patient details">
    <p className="notice" role="alert">Couldn’t load this patient’s record. Refresh to try again.</p>
  </PageWrapper>;
  const { patient, appointments, prescriptions, medicalHistory, vitalSigns } = data;

  return (
    <PageWrapper title="Patient details" subtitle={patient?.name}>

      {/* Patient Info Card */}
      <div className="card" style={{ padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div className="avatar avatar-lg" style={{
            background: "var(--color-primary-light)",
            color: "var(--color-primary)", borderRadius: "50%",
          }}>
            {patient?.name?.[0]}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: "1.125rem", fontWeight: "700", color: "var(--color-text)", marginBottom: "6px" }}>{patient?.name}</h2>
            <div style={{ display: "flex", gap: "20px", flexWrap: "wrap" }}>
              {[
                { label: "DOB", value: formatDate(patient?.dob) },
                { label: "Gender", value: patient?.gender },
                { label: "Blood", value: patient?.bloodGroup?.replace("_", " ") || "—" },
                { label: "Phone", value: patient?.phone || "—" },
              ].map((item) => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", fontWeight: "500" }}>{item.label}:</span>
                  <span style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", fontWeight: "600" }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar" style={{ marginBottom: "1.5rem" }}>
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in" key={activeTab}>

        {/* Overview */}
        {activeTab === "overview" && (
          <div className="detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
            <div className="card" style={{ padding: "1.5rem" }}>
              <h3 style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.9rem", marginBottom: "1rem" }}>Contact Information</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <p style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "4px" }}>Address</p>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text)" }}>{patient?.address || "—"}</p>
                </div>
                <div>
                  <p style={{ fontSize: "0.7rem", color: "var(--color-text-muted)", fontWeight: "600", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "4px" }}>Emergency Contact</p>
                  <p style={{ fontSize: "0.875rem", color: "var(--color-text)" }}>{patient?.emergencyContact || "—"}</p>
                </div>
              </div>
            </div>
            <div className="card" style={{ padding: "1.5rem" }}>
              <h3 style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.9rem", marginBottom: "1rem" }}>Summary</h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                {[
                  { label: "Total Appointments", value: appointments?.length },
                  { label: "Total Prescriptions", value: prescriptions?.length },
                  { label: "Medical Conditions", value: medicalHistory?.length },
                ].map((item) => (
                  <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)" }}>{item.label}</p>
                    <p style={{ fontSize: "1rem", fontWeight: "700", color: "var(--color-text)" }}>{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Appointments */}
        {activeTab === "appointments" && (
          <div className="card table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th><th>Reason</th><th>Status</th><th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {appointments?.length === 0 ? (
                  <tr><td colSpan={4}><div className="empty-state"><h3>No appointments</h3></div></td></tr>
                ) : appointments?.map((appt) => (
                  <tr key={appt.id}>
                    <td style={{ color: "var(--color-text)" }}>{formatAppointmentTime(appt.date)}</td>
                    <td style={{ color: "var(--color-text)" }}>{appt.reason}</td>
                    <td><span className={`status-badge ${getStatusColor(appt.status)}`}>{appt.status?.toLowerCase()}</span></td>
                    <td style={{ color: "var(--color-text-secondary)" }}>{appt.notes || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Prescriptions */}
        {activeTab === "prescriptions" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {prescriptions?.length === 0 ? (
              <div className="card empty-state"><h3>No prescriptions</h3></div>
            ) : prescriptions?.map((presc) => (
              <div key={presc.id} className="card" style={{ padding: "1.5rem" }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: presc.notes ? "0.75rem" : "1rem" }}>
                  <div>
                    <h3 style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.95rem" }}>{presc.diagnosis}</h3>
                    <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)", marginTop: "3px" }}>{formatDateTime(presc.createdAt)}</p>
                  </div>
                </div>
                {presc.notes && <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", marginBottom: "1rem", fontStyle: "italic" }}>{presc.notes}</p>}
                <MedicineList medicines={presc.medicines} />
              </div>
            ))}
          </div>
        )}

        {/* Medical History */}
        {activeTab === "history" && (
          <div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
              <button onClick={() => setShowHistoryModal(true)} className="btn btn-primary" style={{ fontSize: "0.84rem" }}>
                + Add Condition
              </button>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {medicalHistory?.length === 0 ? (
                <div className="card empty-state">
                  <div className="empty-state-icon"><Heart size={22} /></div>
                  <h3>No medical history</h3>
                  <p>Add conditions using the button above</p>
                </div>
              ) : medicalHistory?.map((item) => (
                <div key={item.id} className="card" style={{
                  padding: "1.25rem 1.5rem",
                  display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexWrap: "wrap", gap: "12px",
                }}>
                  <div>
                    <h4 style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.9rem" }}>{item.condition}</h4>
                    <div style={{ display: "flex", gap: "16px", marginTop: "6px" }}>
                      <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)" }}>Diagnosed: {formatDate(item.diagnosedAt)}</p>
                      <p style={{ fontSize: "0.8rem", color: item.resolvedAt ? "var(--color-success)" : "var(--color-warning)" }}>
                        {item.resolvedAt ? `Resolved: ${formatDate(item.resolvedAt)}` : "Ongoing"}
                      </p>
                    </div>
                    {item.notes && <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", marginTop: "8px" }}>{item.notes}</p>}
                  </div>
                  <span className={`status-badge ${getSeverityColor(item.severity)}`}>{item.severity}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Vital Signs */}
        {activeTab === "vitals" && (
          <div>
            <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "1rem" }}>
              <button onClick={() => setShowVitalsModal(true)} className="btn btn-primary" style={{ fontSize: "0.84rem" }}>
                + Record Vitals
              </button>
            </div>
            <div className="card table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Date</th><th>BP</th><th>Heart Rate</th><th>Temp</th><th>Weight</th><th>SpO2</th>
                  </tr>
                </thead>
                <tbody>
                  {vitalSigns?.length === 0 ? (
                    <tr><td colSpan={6}><div className="empty-state">
                      <div className="empty-state-icon"><Activity size={22} /></div>
                      <h3>No vitals recorded</h3><p>Record vitals using the button above</p>
                    </div></td></tr>
                  ) : vitalSigns?.map((v) => (
                    <tr key={v.id}>
                      <td style={{ color: "var(--color-text)" }}>{formatDateTime(v.recordedAt)}</td>
                      <td><span style={{ fontWeight: "600", color: "var(--color-text)", background: "var(--color-bg-subtle)", padding: "3px 10px", borderRadius: "6px", fontSize: "0.84rem" }}>{v.bloodPressure || "—"}</span></td>
                      <td style={{ color: "var(--color-text)" }}>{v.heartRate ? `${v.heartRate} bpm` : "—"}</td>
                      <td style={{ color: "var(--color-text)" }}>{v.temperature ? `${v.temperature}°C` : "—"}</td>
                      <td style={{ color: "var(--color-text)" }}>{v.weight ? `${v.weight} kg` : "—"}</td>
                      <td style={{ color: "var(--color-text)" }}>{v.oxygenSat ? `${v.oxygenSat}%` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Vitals Modal */}
      {showVitalsModal && (
        <Modal label="Record vital signs" width={480} onDismiss={() => setShowVitalsModal(false)}>
            <h3 style={{ fontWeight: "800", color: "var(--color-text)", fontSize: "1.05rem", marginBottom: "1.5rem" }}>Record Vital Signs</h3>
            <form onSubmit={handleAddVitals} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div className="detail-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                {[
                  { label: "Blood Pressure", key: "bloodPressure", placeholder: "120/80" },
                  { label: "Heart Rate (bpm)", key: "heartRate", placeholder: "78" },
                  { label: "Temperature (°C)", key: "temperature", placeholder: "°C" },
                  { label: "Weight (kg)", key: "weight", placeholder: "65" },
                  { label: "Height (cm)", key: "height", placeholder: "170" },
                  { label: "SpO2 (%)", key: "oxygenSat", placeholder: "98" },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="form-label" htmlFor={field.key}>{field.label}</label>
                    <input
                      type="text"
                      id={field.key} placeholder={field.placeholder}
                      value={vitalsForm[field.key]}
                      onChange={(e) => setVitalsForm({ ...vitalsForm, [field.key]: e.target.value })}
                      className="form-input"
                    />
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "0.5rem" }}>
                <button type="button" onClick={() => setShowVitalsModal(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Vitals</button>
              </div>
            </form>
        </Modal>
      )}

      {/* Medical History Modal */}
      {showHistoryModal && (
        <Modal label="Add medical condition" width={480} onDismiss={() => setShowHistoryModal(false)}>
            <h3 style={{ fontWeight: "800", color: "var(--color-text)", fontSize: "1.05rem", marginBottom: "1.5rem" }}>Add Medical Condition</h3>
            <form onSubmit={handleAddHistory} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div>
                <label className="form-label" htmlFor="condition">Condition</label>
                <input id="condition" type="text" placeholder="e.g. Type 2 Diabetes" value={historyForm.condition} onChange={(e) => setHistoryForm({ ...historyForm, condition: e.target.value })} required className="form-input" />
              </div>
              <div>
                <label className="form-label" htmlFor="severity">Severity</label>
                <select id="severity" value={historyForm.severity} onChange={(e) => setHistoryForm({ ...historyForm, severity: e.target.value })} className="form-input">
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                </select>
              </div>
              <div>
                <label className="form-label" htmlFor="diagnosed">Diagnosed At</label>
                <input id="diagnosed" type="date" value={historyForm.diagnosedAt} onChange={(e) => setHistoryForm({ ...historyForm, diagnosedAt: e.target.value })} required className="form-input" />
              </div>
              <div>
                <label className="form-label" htmlFor="notes">Notes</label>
                <textarea id="notes" placeholder="Additional notes..." value={historyForm.notes} onChange={(e) => setHistoryForm({ ...historyForm, notes: e.target.value })} rows={3} className="form-input" style={{ resize: "none" }} />
              </div>
              <div style={{ display: "flex", gap: "10px", marginTop: "0.5rem" }}>
                <button type="button" onClick={() => setShowHistoryModal(false)} className="btn btn-outline" style={{ flex: 1 }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Condition</button>
              </div>
            </form>
        </Modal>
      )}

    </PageWrapper>
  );
}