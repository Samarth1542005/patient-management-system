import SuggestTimes from "./SuggestTimes";
import { useSearchParams } from "react-router-dom";
import { useState, useEffect, useCallback } from "react";
import { CalendarDays, Clock, CheckCircle, XCircle, CalendarClock, Mail } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getDoctorAppointments, updateAppointmentStatus, resendSuggestions } from "../../api/appointments";
import { formatAppointmentTime, getStatusColor } from "../../lib/utils";

const emailOutcomes = {
  accepted: "The email provider accepted the notification.",
  auth_failed: "The mail provider rejected the sender. Ask your administrator to check the mail credentials.",
  unconfigured: "Email is not configured. Ask your administrator to enable it.",
  missing_recipient: "The patient has no email address on file.",
  timeout: "The mail provider timed out. Delivery is unconfirmed.",
  failed: "The email could not be sent. You can retry below.",
};

const filters = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Confirmed", value: "CONFIRMED" },
  { label: "Completed", value: "COMPLETED" },
  { label: "Cancelled", value: "CANCELLED" },
  { label: "Awaiting choice", value: "RESCHEDULED" },
];

export default function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [params, setParams] = useSearchParams();
  const statusFilter = filters.find(f => f.value === params.get("status"))?.value || "";
  const [updating, setUpdating] = useState(null);

  const [selectedAppt, setSelectedAppt] = useState(null);
  const [error, setError] = useState("");
  const [delivery, setDelivery] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getDoctorAppointments(statusFilter ? { status: statusFilter } : {});
      setAppointments(res.data.data);
    } catch {
      setError("Couldn’t load appointments. Refresh to try again.");
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const handleStatusUpdate = async (id, status) => {
    setUpdating(id);
    setDelivery(null);
    try {
      await updateAppointmentStatus(id, { status });
      fetchAppointments();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn’t update this appointment.");
    } finally {
      setUpdating(null);
    }
  };

  async function resend(id) {
    setUpdating(id);
    setError("");
    try {
      const result = await resendSuggestions(id);
      setDelivery({ id, status: result.data.data.emailStatus });
    } catch (err) {
      setDelivery(null);
      if (err.response?.status === 409) await fetchAppointments();
      setError(err.response?.data?.message || "Couldn’t request another email.");
    } finally {
      setUpdating(null);
    }
  }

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

      {error && <p className="notice filter-note" role="alert">{error}</p>}
      {delivery && <div className="notice actions filter-note" role={delivery.status === "accepted" ? "status" : "alert"}>
        <span>Suggestions saved in the patient portal. {emailOutcomes[delivery.status] || "Email delivery is unconfirmed."}</span>
        {delivery.status !== "accepted" && <button className="btn btn-outline" disabled={!!updating}
          onClick={() => resend(delivery.id)}>{updating === delivery.id ? "Retrying…" : "Retry email"}</button>}
        <button className="icon-button" aria-label="Dismiss notification" onClick={() => setDelivery(null)}>×</button>
      </div>}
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
                      <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>{appt.status === "RESCHEDULED" && "Original request · "}{formatAppointmentTime(appt.date)}</p>
                    </div>
                  </div>
                </div>

                <div className="card-actions" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span className={`status-badge ${getStatusColor(appt.status)}`}>
                    {appt.status === "RESCHEDULED" ? "Awaiting choice" : appt.status?.toLowerCase()}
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
                        disabled={updating === appt.id} onClick={() => setSelectedAppt(appt)}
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

                  {appt.status === "RESCHEDULED" && (
                    <div className="visit-actions">
                    <button className="btn btn-outline" onClick={() => setSelectedAppt(appt)}>
                      <CalendarClock size={13}/> Edit suggestions
                    </button>
                    {!!appt.slotSuggestion?.availableSlots?.length && <button className="btn btn-outline"
                      disabled={!!updating} onClick={() => resend(appt.id)}>
                      <Mail size={14}/>{updating === appt.id ? "Sending…" : "Resend email"}
                    </button>}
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

              {appt.status === "RESCHEDULED" && <div className="suggestions">
                <strong>{appt.slotSuggestion?.availableSlots?.length ? "Available suggestions" : "No available times left. Suggest new times."}</strong>
                {appt.slotSuggestion?.availableSlots?.map(time => <span key={time}>{formatAppointmentTime(time)}</span>)}
                {appt.slotSuggestion?.doctorMessage && <p>{appt.slotSuggestion.doctorMessage}</p>}
              </div>}
              {appt.notes && (
                <div style={{ marginTop: "1rem", paddingTop: "1rem", borderTop: "1px solid var(--color-border-light)" }}>
                  <p style={{ fontSize: "0.84rem", color: "var(--color-text-secondary)", background: "var(--color-bg-subtle)", borderRadius: "10px", padding: "10px 14px" }}>{appt.notes}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {selectedAppt && <SuggestTimes visit={selectedAppt} onDismiss={() => setSelectedAppt(null)}
        onSaved={status => {
          setSelectedAppt(null);
          setDelivery({ id: selectedAppt.id, status });
          fetchAppointments();
        }}/>}
    </PageWrapper>
  );
}
