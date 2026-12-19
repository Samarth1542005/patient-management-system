import { useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock3 } from "lucide-react";

const visits = [
  ["Dr. Meera Kapoor", "General medicine", "10:30 am"],
  ["Dr. Aditya Rao", "Physiotherapy", "11:15 am"],
  ["Dr. Nisha Shah", "Dermatology", "2:00 pm"],
  ["Dr. Kiran Iyer", "Ophthalmology", "4:45 pm"],
];

export default function SchedulePreview() {
  const [offset, setOffset] = useState(0);
  const [day, setDay] = useState(2);
  const dates = Array.from({length:7}, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() + offset + i - 2);
    return date;
  });
  const selected = dates[day];
  const first = (selected.getDate() + selected.getMonth()) % visits.length;
  return <section className="preview" aria-label="Interactive example schedule">
    <div className="preview-top"><CalendarDays size={18}/> Appointment preview <span>Sample data</span></div>
    <div className="preview-month">
      <h2 aria-live="polite">{selected.toLocaleDateString("en-IN", {month:"long",year:"numeric"})}</h2>
      <div className="actions">{[-1,1].map(n => <button key={n} className="icon-button" aria-label={n < 0 ? "Previous week" : "Next week"} onClick={() => setOffset(offset + 7*n)}>
        {n < 0 ? <ChevronLeft size={18}/> : <ChevronRight size={18}/>}
      </button>)}</div>
    </div>
    <div className="week">{dates.map((date, i) => <button key={date.toDateString()} aria-pressed={day === i}
      aria-label={date.toDateString()} onClick={() => setDay(i)}>
      <span>{date.toLocaleDateString("en-IN",{ weekday:"short" })}</span>{date.getDate()}
    </button>)}</div>
    <div aria-live="polite">{[visits[first], visits[(first + 1) % visits.length]].sort((a,b) => visits.indexOf(a) - visits.indexOf(b)).map(([name, field, time]) =>
      <div className="preview-row" key={name}>
        <span className="avatar avatar-md">{name.split(" ").slice(1).map(part => part[0]).join("")}</span>
        <div><strong>{name}</strong><small>{field}</small></div>
        <span><Clock3 size={14}/>{time}</span>
      </div>
    )}</div>
  </section>;
}
