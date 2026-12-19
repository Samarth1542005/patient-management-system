import BookAppointment from "./BookAppointment";
import { useLocation, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { CalendarDays, Plus, Clock } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { getMyAppointments, cancelAppointment } from "../../api/appointments";
import { getAllDoctors } from "../../api/doctors";
import { formatAppointmentTime } from "../../lib/utils";

function StatusBadge({ status }) {
  const styles = {
    PENDING: { background: "var(--color-warning-bg)", color: "var(--color-warning)" },
    CONFIRMED: { background: "var(--color-primary-light)", color: "var(--color-primary)" },
    COMPLETED: { background: "var(--color-success-bg)", color: "var(--color-success)" },
    CANCELLED: { background: "var(--color-error-bg)", color: "var(--color-error)" },
  };
  const s = styles[status] || { background: "var(--color-bg-subtle)", color: "var(--color-text-secondary)" };
  return (
    <span className="status-badge" style={{ background: s.background, color: s.color }}>
      {status?.toLowerCase()}
    </span>
  );
}

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const { state, search } = useLocation();
  const [showModal, setShowModal] = useState(!!state?.book);
  const pending = new URLSearchParams(search).get("status") === "PENDING";
  const visible = pending ? appointments.filter(a => a.status === "PENDING") : appointments;
  const [cancelling, setCancelling] = useState(null);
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

  const handleCancel = async (id) => {
    setConfirmation("");
    setCancelling(id);
    try {
      await cancelAppointment(id);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.message || "Couldn’t cancel this appointment. Try again.");
    } finally {
      setCancelling(null);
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
      {pending && <div className="actions filter-note">Pending appointments <Link to="/patient/appointments">Show all</Link></div>}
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
          <h3>{pending ? "No pending appointments" : "No appointments yet"}</h3>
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
                    <p style={{ fontSize: "0.75rem", color: "var(--color-text-muted)" }}>{formatAppointmentTime(appt.date)}</p>
                  </div>
                </div>
              </div>

              <div className="card-actions" style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <StatusBadge status={appt.status} />
                {appt.status === "PENDING" && (
                  <button
                    onClick={() => handleCancel(appt.id)}
                    disabled={cancelling === appt.id}
                    className="btn btn-danger"
                    style={{
                      padding: "6px 14px", fontSize: "0.8rem",
                      opacity: cancelling === appt.id ? 0.5 : 1,
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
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
