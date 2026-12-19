import BookAppointment from "./BookAppointment";
import { useLocation, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { CalendarDays, Plus, Clock } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getMyAppointments, cancelAppointment, acceptSlot } from "../../api/appointments";
import { getAllDoctors } from "../../api/doctors";
import { formatAppointmentTime } from "../../lib/utils";

function StatusBadge({ status }) {
  const styles = {
    RESCHEDULED: { background: "var(--color-warning-bg)", color: "var(--color-warning)" },
    PENDING: { background: "var(--color-warning-bg)", color: "var(--color-warning)" },
    CONFIRMED: { background: "var(--color-primary-light)", color: "var(--color-primary)" },
    COMPLETED: { background: "var(--color-success-bg)", color: "var(--color-success)" },
    CANCELLED: { background: "var(--color-error-bg)", color: "var(--color-error)" },
  };
  const s = styles[status] || { background: "var(--color-bg-subtle)", color: "var(--color-text-secondary)" };
  return (
    <span className="status-badge" style={{ background: s.background, color: s.color }}>
      {status === "RESCHEDULED" ? "Choose a time" : status?.toLowerCase()}
    </span>
  );
}

function ChooseTime({ visit, busy, onAccept }) {
  const [choice, setChoice] = useState("");
  const times = visit.slotSuggestion?.availableSlots || [];
  return <form className="suggestions" onSubmit={event => {
    event.preventDefault();
    if (!busy && times.includes(choice)) onAccept(visit.id, choice);
  }}>
    <strong>{visit.doctor.name} requested a new time</strong>
    {visit.slotSuggestion?.doctorMessage && <p>{visit.slotSuggestion.doctorMessage}</p>}
    {times.length ? <>
      <p>The original time was released. Select a time below to confirm this visit.</p>
      {times.map(time => <label key={time}>
        <input name="time" type="radio" value={time} checked={choice === time}
          disabled={busy} onChange={() => setChoice(time)}/>
        {formatAppointmentTime(time)}
      </label>)}
      <div><button disabled={busy || !times.includes(choice)} className="btn btn-primary">Confirm new time</button></div>
    </> : <p>None of the suggested times are available. Ask the clinic for new times, or cancel this request and book another visit.</p>}
  </form>;
}

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const { state, search } = useLocation();
  const [showModal, setShowModal] = useState(!!state?.book);
  const filter = new URLSearchParams(search).get("status");
  const pending = filter === "PENDING";
  const choosing = filter === "RESCHEDULED";
  const visible = pending || choosing ? appointments.filter(a => a.status === filter) : appointments;
  const [updating, setUpdating] = useState(null);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError("");
    try {
      const [apptRes, doctorRes] = await Promise.all([
        getMyAppointments(),
        getAllDoctors(),
      ]);
      setAppointments(apptRes.data.data);
      setDoctors(doctorRes.data.data);
    } catch {
      setError("Couldn’t load appointments. Refresh to try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  const handleAccept = async (id, date) => {
    if (updating) return;
    setUpdating(id);
    setConfirmation("");
    setError("");
    try {
      await acceptSlot(id, date);
      setConfirmation("Appointment confirmed for " + formatAppointmentTime(date) + ".");
      await fetchData();
    } catch (err) {
      if (err.response?.status === 409) await fetchData();
      setError(err.response?.data?.message || "Couldn’t confirm this time. Refresh and try again.");
    } finally {
      setUpdating(null);
    }
  };

  const handleCancel = async (id) => {
    setConfirmation("");
    setUpdating(id);
    try {
      await cancelAppointment(id);
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn’t cancel this appointment. Try again.");
    } finally {
      setUpdating(null);
    }
  };

  return (
    <PageWrapper
      title="Appointments"
      subtitle="View and manage your appointments"
      action={
        <button onClick={() => setShowModal(true)} className="btn btn-primary">
          <Plus size={16} /> Book appointment
        </button>
      }
    >
      {confirmation && <p className="notice filter-note" role="status">{confirmation}</p>}
      {error && <p className="notice filter-note" role="alert">{error}</p>}
      {(pending || choosing) && <div className="actions filter-note">{pending ? "Pending appointments" : "Choose a new time"} <Link to="/patient/appointments">Show all</Link></div>}
      {loading ? (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "16rem" }}>
          <div style={{
            width: "32px", height: "32px",
            border: "3px solid var(--color-primary)", borderTopColor: "transparent",
            borderRadius: "50%", animation: "spin 0.8s linear infinite",
          }} />
        </div>
      ) : visible.length === 0 ? (
        <div className="card empty-state">
          <div className="empty-state-icon"><CalendarDays size={24} /></div>
          <h3>{pending ? "No pending appointments" : choosing ? "No times to choose" : "No appointments yet"}</h3>
          <p>Use the button above to book an appointment.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {visible.map((appt) => (
            <div key={appt.id} className="card card-row" style={{
              padding: "1.25rem 1.5rem",
              display: "flex", alignItems: "center", justifyContent: "space-between",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                <div className="avatar avatar-md" style={{ background: "var(--color-primary-light)", color: "var(--color-primary)" }}>
                  {appt.doctor?.name?.[0]}
                </div>
                <div>
                  <p style={{ fontWeight: "700", color: "var(--color-text)", fontSize: "0.95rem" }}>{appt.doctor?.name}</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--color-text-secondary)", marginTop: "2px" }}>{appt.doctor?.specialization}</p>
                  <p style={{ fontSize: "0.8rem", color: "var(--color-text-muted)", marginTop: "3px" }}>{appt.reason}</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "5px", marginTop: "5px" }}>
                    <Clock size={11} color="var(--color-text-muted)" />
                    <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>{appt.status === "RESCHEDULED" && "Original request · "}{formatAppointmentTime(appt.date)}</p>
                  </div>
                </div>
              </div>

              <div className="card-actions" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <StatusBadge status={appt.status} />
                {["PENDING", "RESCHEDULED"].includes(appt.status) && (
                  <button
                    onClick={() => handleCancel(appt.id)}
                    disabled={!!updating}
                    className="btn btn-danger"
                    style={{
                      padding: "6px 14px", fontSize: "0.8rem",
                      opacity: updating === appt.id ? 0.5 : 1,
                    }}
                  >
                    {appt.status === "RESCHEDULED" ? "Cancel request" : "Cancel"}
                  </button>
                )}
              </div>
              {appt.status === "RESCHEDULED" && <ChooseTime visit={appt} busy={!!updating} onAccept={handleAccept}/>}
            </div>
          ))}
        </div>
      )}

      {showModal && <BookAppointment doctors={doctors} loading={loading}
        onDismiss={() => setShowModal(false)}
        onBooked={({ doctor, date }) => {
          setShowModal(false);
          setConfirmation("Requested a visit with " + doctor + " on " + date + ". Awaiting confirmation.");
          fetchData();
        }} />}
    </PageWrapper>
  );
}
