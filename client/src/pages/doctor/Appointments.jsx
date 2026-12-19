import Modal from "../../components/shared/Modal";
import { useSearchParams } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { CalendarDays, Clock, CheckCircle, XCircle, CalendarClock, Plus, Trash2 } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getDoctorAppointments, updateAppointmentStatus, suggestSlots } from "../../api/appointments";
import { formatAppointmentTime, getStatusColor } from "../../lib/utils";

const filters = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Rescheduled", value: "RESCHEDULED" },
];

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const statusFilter = filters.find(f => f.value === params.get("status"))?.value || "";
  const [updating, setUpdating] = useState(null);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedAppt, setSelectedAppt] = useState(null);
  const [slots, setSlots] = useState([""]);
  const [doctorMessage, setDoctorMessage] = useState("");
  const [suggesting, setSuggesting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDoctorAppointments(statusFilter ? { status: statusFilter } : {});
      setAppointments(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const handleStatusUpdate = async (id, status) => {
    setUpdating(id);
    try {
      await updateAppointmentStatus(id, { status });
      fetchAppointments();
    } catch (err) {
      console.error(err);
    } finally {
      setUpdating(null);
    }
  };

  const openModal = (appt) => {
    setSelectedAppt(appt);
    setSlots([""]);
    setDoctorMessage("");
    setSuccessMsg("");
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setSelectedAppt(null);
  };

  const handleSlotChange = (i, value) => {
    const updated = [...slots];
    updated[i] = value;
    setSlots(updated);
  };

  const addSlot = () => setSlots([...slots, ""]);

  const removeSlot = (i) => setSlots(slots.filter((_, idx) => idx !== i));

  const handleSuggestSlots = async () => {
    const validSlots = slots.filter((s) => s.trim() !== "");
    if (validSlots.length === 0) return;

    setSuggesting(true);
    try {
      await suggestSlots(selectedAppt.id, {
        suggestedSlots: validSlots,
        doctorMessage: doctorMessage.trim() || undefined,
      });
      setSuccessMsg("Slots suggested and email sent to patient!");
      fetchAppointments();
      setTimeout(() => closeModal(), 2000);
    } catch (err) {
      console.error(err);
    } finally {
      setSuggesting(false);
    }
  };

  return (
    <PageWrapper title="Appointments" subtitle="Manage and update patient appointments">

      <select className="form-input status-select filter-note" aria-label="Filter appointments" value={statusFilter}
        onChange={e=>setParams(e.target.value ? {status:e.target.value} : {})}>
        {filters.map(f=><option key={f.value} value={f.value}>{f.value ? f.label : "All appointments"}</option>)}
      </select>
      <div className="tab-bar status-tabs filter-note">
        {filters.map(f => <button key={f.value} className={statusFilter === f.value ? "tab-btn active" : "tab-btn"}
          aria-pressed={statusFilter === f.value} onClick={() => setParams(f.value ? {status:f.value} : {})}>{f.label}</button>)}
      </div>

      {/* Appointments */}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "16rem" }}>
          <div style={{
            width: "32px", height: "32px",
            border: "3px solid var(--color-primary)", borderTopColor: "transparent",
            borderRadius: "50%", animation: "spin 0.8s linear infinite",
          }} />
        </div>
      ) : appointments.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon">
            <CalendarDays size={24} color="var(--color-text-muted)" />
          </div>
          <h3>No appointments found</h3>
          <p>Try changing the filter above</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {appointments.map((appt) => (
            <div key={appt.id} className="card" style={{
              padding: "1.25rem 1.5rem",
            }}>
              <div className="card-row" style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  <div className="avatar avatar-md" style={{ background: "var(--color-primary-light)", color: "var(--color-primary)" }}>
                    {appt.patient?.name?.[0]}
                  </div>
                  <div>
                    <p style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.95rem" }}>{appt.patient?.name}</p>
                    <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", marginTop: "3px" }}>{appt.reason}</p>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "6px" }}>
                      <Clock size={12} color="var(--color-text-muted)" />
                      <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>{formatAppointmentTime(appt.date)}</p>
                    </div>
                  </div>
                </div>

                <div className="card-actions" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span className={`status-badge ${getStatusColor(appt.status)}`}>
                    {appt.status?.toLowerCase()}
                  </span>

                  {appt.status === "PENDING" && (
                    <div className="visit-actions">
                      <button
                        onClick={() => handleStatusUpdate(appt.id, "CONFIRMED")}
                        disabled={updating === appt.id}
                        className="btn btn-primary"
                      >
                        <CheckCircle size={13} /> Confirm
                      </button>
                      <button
                        onClick={() => openModal(appt)}
                        className="btn btn-outline"
                      >
                        <CalendarClock size={13} /> Suggest slots
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(appt.id, "CANCELLED")}
                        disabled={updating === appt.id}
                        className="btn btn-danger"
                      >
                        <XCircle size={13} /> Cancel
                      </button>
                    </div>
                  )}

                  {appt.status === "CONFIRMED" && (
                    <button
                      onClick={() => handleStatusUpdate(appt.id, "COMPLETED")}
                      disabled={updating === appt.id}
                      className="btn btn-success"
                    >
                      <CheckCircle size={13} /> Mark complete
                    </button>
                  )}
                </div>
              </div>

              {appt.notes && (
                <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--color-border-light)" }}>
                  <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", background: "var(--color-bg-subtle)", borderRadius: "10px", padding: "10px 14px" }}>{appt.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Suggest slots Modal */}
      {modalOpen && (
        <Modal label="Suggest new times" width={480} onDismiss={closeModal}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ margin: 0, color: "var(--color-text)", fontSize: "1.1rem", fontWeight: "700" }}>Suggest New Slots</h3>
                <p style={{ margin: "4px 0 0", fontSize: "0.84rem", color: "var(--color-text-secondary)" }}>
                  For {selectedAppt?.patient?.name}
                </p>
              </div>
              <button onClick={closeModal} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "1.4rem", color: "var(--color-text-muted)" }} aria-label="Close dialog">×</button>
            </div>

            {/* Slot Inputs */}
            <div style={{ marginBottom: "1rem" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: "600", color: "var(--color-text)", display: "block", marginBottom: "8px" }}>
                Available Slots
              </label>
              {slots.map((slot, i) => (
                <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
                  <input
                    type="text"
                    value={slot}
                    onChange={(e) => handleSlotChange(i, e.target.value)}
                    placeholder="e.g. 2026-04-10 10:00 AM" className="form-input" aria-label={"Available slot "+(i+1)}
                  />
                  {slots.length > 1 && (
                    <button
                      onClick={() => removeSlot(i)} aria-label="Remove slot"
                      style={{ background: "var(--color-error-bg)", border: "none", borderRadius: "10px", padding: "0 12px", cursor: "pointer", color: "var(--color-error)" }}
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={addSlot}
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  background: "none", border: "1.5px dashed var(--input-border)",
                  borderRadius: "10px", padding: "8px 14px",
                  fontSize: "0.84rem", color: "var(--color-text-secondary)", cursor: "pointer",
                  fontFamily: "inherit", width: "100%", justifyContent: "center",
                  marginTop: "4px",
                }}
              >
                <Plus size={14} /> Add another slot
              </button>
            </div>

            {/* Doctor Message */}
            <div style={{ marginBottom: "1.5rem" }}>
              <label style={{ fontSize: "0.84rem", fontWeight: "600", color: "var(--color-text)", display: "block", marginBottom: "8px" }}>
                Message to Patient <span style={{ color: "var(--color-text-muted)", fontWeight: "400" }}>(optional)</span>
              </label>
              <textarea
                value={doctorMessage}
                onChange={(e) => setDoctorMessage(e.target.value)}
                placeholder="e.g. Please choose a slot that works for you."
                rows={3} className="form-input" aria-label="Message to patient"
              />
            </div>

            {successMsg && (
              <div style={{ background: "var(--color-success-bg)", border: "1px solid var(--color-border)", borderRadius: "10px", padding: "10px 14px", marginBottom: "1rem" }}>
                <p style={{ margin: 0, color: "var(--color-success)", fontSize: "0.84rem", fontWeight: "600" }}>{successMsg}</p>
              </div>
            )}

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                onClick={closeModal}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                onClick={handleSuggestSlots}
                disabled={suggesting || slots.every((s) => s.trim() === "")}
                className="btn btn-primary"
              >
                {suggesting ? "Sending..." : "Send Slot Suggestions"}
              </button>
            </div>
        </Modal>
      )}

    </PageWrapper>
  );
}