import { formatAppointmentTime } from "../../lib/utils";
import { useEffect, useEffectEvent, useState } from "react";
import { ChevronLeft, ChevronRight, X, LockKeyhole, Check, RefreshCw } from "lucide-react";
import Modal from "../../components/shared/Modal";
import { bookAppointment, getAvailability } from "../../api/appointments";
import "./booking.css";

const dayLabel = (date, options) => new Date(date + "T00:00:00Z")
  .toLocaleDateString("en-IN", { ...options, timeZone: "UTC" });
const moveDays = (date, days) => {
  const next = new Date(date + "T00:00:00Z");
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
};
const freeCount = day => day.slots.filter(slot => slot.status === "free").length;

function SlotCalendar({ week, date, selectDate, changeWeek, selected, selectSlot }) {
  const { days, today, durationMinutes, timeZone } = week;
  const current = days.find(day => day.date === date) || days[0];
  const first = days[0].date;
  const previous = moveDays(first, -7);
  const formatTime = new Intl.DateTimeFormat("en-IN", { timeZone, hour:"numeric", minute:"2-digit", hour12:true });
  const time = iso => formatTime.format(new Date(iso));
  const dateTitle = dayLabel(current.date, { weekday:"long", day:"numeric", month:"short" });
  return <section className="calendar" aria-label="Doctor availability">
    <div className="calendar-header">
      <div>
        <h3>{dayLabel(current.date, { month:"long", year:"numeric" })}</h3>
        <small>{durationMinutes} min per visit · India time (IST)</small>
      </div>
      <div className="calendar-controls">
        <button type="button" className="icon-button" aria-label="Previous week" disabled={first <= today}
          onClick={() => changeWeek(previous < today ? today : previous)}><ChevronLeft size={17}/></button>
        <button type="button" className="btn btn-outline" onClick={() => changeWeek(today)}>Today</button>
        <button type="button" className="icon-button" aria-label="Next week"
          onClick={() => changeWeek(moveDays(first,7))}><ChevronRight size={17}/></button>
      </div>
    </div>
    <div className="booking-days">
      {days.map(day => {
        const available = freeCount(day);
        const state = day.slots.length === 0 ? "Closed" : available ? available + " free" : day.slots.every(s => s.status === "past") ? "Ended" : "Full";
        return <button key={day.date} type="button" aria-pressed={current.date === day.date}
          aria-label={dayLabel(day.date,{weekday:"long",day:"numeric",month:"long"})+", "+state}
          onClick={() => selectDate(day.date)}>
          <span>{dayLabel(day.date,{weekday:"short"})}</span>
          <strong>{Number(day.date.slice(-2))}</strong>
          <small>{state}</small>
        </button>;
      })}
    </div>
    <div className="calendar-header slot-heading">
      <h4>{dateTitle}</h4>
      <input className="form-input" aria-label="Jump to date" type="date" min={today} max="9999-12-24" value={current.date}
        onChange={e => {
          const value = e.target.value;
          if (!value || !e.target.validity.valid) return;
          if (days.some(d => d.date === value)) selectDate(value);
          else changeWeek(value);
        }}/>
    </div>
    {current.slots.length ? <>
      <div className="slot-key">
        <span><i/>Free</span><span><LockKeyhole size={13}/>Occupied</span>
        {current.slots.some(s => s.status === "past") && <span className="past-key">Past</span>}
      </div>
      <div className="time-slots">
        {current.slots.map(slot => <button type="button" key={slot.start}
          disabled={slot.status !== "free"} className={"slot "+slot.status}
          aria-label={time(slot.start)+", "+slot.status} aria-pressed={selected === slot.start}
          onClick={() => selectSlot(slot.start)}>
          {slot.status === "occupied" && <LockKeyhole size={12}/>}
          {selected === slot.start && <Check size={13}/>}
          {time(slot.start)}
        </button>)}
      </div>
    </> : <p className="calendar-note">The clinic is closed on Sundays. Choose another day.</p>}
    {!!current.slots.length && !freeCount(current) && <p className="calendar-note">No times left for this date. Choose another day.</p>}
    {selected && <p className="selection" role="status"><Check size={15}/> {dateTitle} at {time(selected)} IST</p>}
  </section>;
}

export default function BookAppointment({ doctors, loading, onDismiss, onBooked }) {
  const [doctorId, setDoctor] = useState("");
  const [start, setStart] = useState();
  const [week, setWeek] = useState(null);
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const showWeek = useEffectEvent(calendar => {
    setLoadError("");
    setWeek(calendar);
    if (!day || !calendar.days.some(d => d.date === day)) {
      setDay((calendar.days.find(d => freeCount(d)) || calendar.days[0]).date);
    }
    if (slot && !calendar.days.some(d => d.slots.some(s => s.start === slot && s.status === "free"))) {
      setSlot("");
      setError("Your selected time is no longer available. Choose another slot.");
    }
  });

  useEffect(() => {
    if (!doctorId || submitting) return;
    const controller = new AbortController();
    let loadingWeek = false;
    async function load() {
      if (loadingWeek) return;
      loadingWeek = true;
      try {
        const { data } = await getAvailability(doctorId, start, controller.signal);
        if (controller.signal.aborted) return;
        showWeek(data.data);
      } catch {
        if (!controller.signal.aborted) {
          setWeek(null);
          setSlot("");
          setLoadError("Couldn’t load availability. Please try again.");
        }
      } finally {
        loadingWeek = false;
      }
    }
    load();
    const interval = setInterval(() => { if (!document.hidden) load(); }, 30000);
    window.addEventListener("focus",load);
    return () => {
      controller.abort();
      window.removeEventListener("focus",load);
      clearInterval(interval);
    };
  }, [doctorId, start, refresh, submitting]);

  function selectDate(date) {
    setDay(date);
    setSlot("");
    setError("");
  }

  function changeWeek(date) {
    setWeek(null);
    setLoadError("");
    setStart(date);
    selectDate(date || "");
    setRefresh(n => n + 1);
  }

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
      setWeek(null);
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
            onChange={e => { setDoctor(e.target.value); changeWeek(); }}>
            <option value="">{loading ? "Loading doctors…" : "Choose a doctor"}</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.name} — {d.specialization}</option>)}
          </select>
        </div>
        {!doctorId && <p className="calendar-note">{!loading && !doctors.length ? "No doctors available. Close this form and refresh to try again." : "Choose a doctor to see free and occupied times."}</p>}
        {doctorId && !week && !loadError && <p className="calendar-note" role="status">Loading calendar…</p>}
        {loadError && <div className="actions"><p role="alert">{loadError}</p>
          <button type="button" className="btn btn-outline" onClick={() => { setLoadError(""); setRefresh(n=>n+1); }}><RefreshCw size={14}/> Retry</button>
        </div>}
        {week && <SlotCalendar week={week} date={day} selectDate={selectDate} changeWeek={changeWeek}
          selected={slot} selectSlot={value => { setSlot(value); setError(""); }} />}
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
