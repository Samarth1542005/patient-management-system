import { formatAppointmentTime } from "../../lib/utils";
import { useState } from "react";
import { X } from "lucide-react";
import Modal from "../../components/shared/Modal";
import { bookAppointment } from "../../api/appointments";
import AvailabilityCalendar from "../../components/shared/AvailabilityCalendar";

export default function BookAppointment({ doctors, loading, onDismiss, onBooked }) {
  const [doctorId, setDoctor] = useState("");
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!doctorId || !slot || !reason.trim() || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      await bookAppointment({ doctorId, date:slot, reason:reason.trim() });
      onBooked({ doctor: doctors.find(d => d.id === doctorId)?.name || "your doctor", date: formatAppointmentTime(slot) });
    } catch (err) {
      setSlot("");
      setError(err.response?.data?.message || "Booking failed. Check availability and try again.");
      setSubmitting(false);
    }
  }

  return <Modal label="Book appointment" width={680} onDismiss={event => { if (submitting) event?.preventDefault(); else onDismiss(); }}>
    <form className="booking" onSubmit={submit}>
      <div className="calendar-header">
        <h2>Book appointment</h2>
        <button className="icon-button" aria-label="Close dialog" type="button" disabled={submitting} onClick={onDismiss}><X size={18}/></button>
      </div>
      <fieldset disabled={submitting}>
        <div>
          <label htmlFor="doctor" className="form-label">Doctor</label>
          <select id="doctor" required className="form-input" value={doctorId}
            onChange={e => { setDoctor(e.target.value); setSlot(""); setError(""); }}>
            <option value="">{loading ? "Loading doctors…" : "Choose a doctor"}</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>)}
          </select>
        </div>
        {!doctorId && <p className="calendar-note">{!loading && !doctors.length ? "No doctors available. Close this form and refresh to try again." : "Choose a doctor to see free and occupied times."}</p>}
        {doctorId && <AvailabilityCalendar key={doctorId} doctorId={doctorId} submitting={submitting}
          slot={slot} setSlot={setSlot} setError={setError} />}
        {error && <p role="alert" className="notice">{error}</p>}
        <div>
          <label className="form-label" htmlFor="reason">Reason for visit</label>
          <textarea id="reason" value={reason} onChange={e=>setReason(e.target.value)}
            rows={2} required className="form-input" placeholder="What would you like to discuss?" />
        </div>
      </fieldset>
      <div className="booking-footer">
        <button className="btn btn-outline" type="button" disabled={submitting} onClick={onDismiss}>Cancel</button>
        <button className="btn btn-primary" disabled={!slot || !reason.trim() || submitting}>
          {submitting ? "Booking…" : "Book appointment"}
        </button>
      </div>
    </form>
  </Modal>;
}
