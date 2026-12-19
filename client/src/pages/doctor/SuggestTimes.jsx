import { useState } from "react";
import { X } from "lucide-react";
import Modal from "../../components/shared/Modal";
import AvailabilityCalendar from "../../components/shared/AvailabilityCalendar";
import { suggestSlots } from "../../api/appointments";
import { formatAppointmentTime } from "../../lib/utils";

export default function SuggestTimes({ visit, onDismiss, onSaved }) {
  const [slots, setSlots] = useState(visit.slotSuggestion?.availableSlots || []);
  const [message, setMessage] = useState(visit.slotSuggestion?.doctorMessage || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    if (saving || !slots.length) return;
    setError("");
    setSaving(true);
    try {
      const result = await suggestSlots(visit.id, { suggestedSlots: slots, doctorMessage: message.trim() });
      onSaved(result.data.data.emailStatus);
    } catch (err) {
      setError(err.response?.data?.message || "Couldn’t save suggestions. Please try again.");
      setSaving(false);
    }
  }

  return <Modal label="Suggest new times" width={680}
    onDismiss={event => { if (saving) event?.preventDefault(); else onDismiss(); }}>
    <form className="booking suggest-times" onSubmit={submit}>
      <div className="calendar-header">
        <h2>Suggest new times</h2>
        <button type="button" className="icon-button" aria-label="Close dialog" disabled={saving} onClick={onDismiss}><X size={18}/></button>
      </div>
      <div className="original-time">
        <strong>{visit.patient.name}</strong>
        <p className="calendar-note">Original request · {formatAppointmentTime(visit.date)}</p>
      </div>
      <div>
        <strong>Choose up to six alternatives</strong>
        <p className="calendar-note">{visit.status === "RESCHEDULED"
          ? "Saving replaces the previous suggestions." : "Sending releases the original time."} The patient confirms one available time.</p>
      </div>
      <fieldset disabled={saving}>
        <AvailabilityCalendar doctorId={visit.doctorId} original={visit.date} submitting={saving} slot={slots} setSlot={setSlots} setError={setError}/>
        {!!slots.length && <div className="actions chosen-times">
          {slots.map(time => <button className="btn btn-outline" key={time} type="button"
            aria-label={"Remove " + formatAppointmentTime(time)}
            onClick={() => { setSlots(slots.filter(s => s !== time)); setError(""); }}>
            {formatAppointmentTime(time)} <X size={14}/>
          </button>)}
        </div>}
        <label>
          <span className="form-label">Message in the patient portal (optional)</span>
          <textarea className="form-input" rows={2} value={message} maxLength={500}
            onChange={event => setMessage(event.target.value)}/>
        </label>
      </fieldset>
      <div className="booking-footer">
        {error && <p className="notice" role="alert" style={{ width: "100%" }}>{error}</p>}
        <span aria-live="polite">{slots.length} of 6 selected</span>
        <button className="btn btn-outline" type="button" disabled={saving} onClick={onDismiss}>Cancel</button>
        <button className="btn btn-primary" disabled={!slots.length || saving}>{saving ? "Saving and emailing…" : "Send suggestions"}</button>
      </div>
    </form>
  </Modal>;
}
