import { createElement } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, FileText } from "lucide-react";
import { formatAppointmentTime, formatDateTime, getStatusColor } from "../../lib/utils";

export function Metrics({ items }) {
  return <div className={"card metrics metric-grid-"+items.length}>
    {items.map(([name,value,Icon,to]) => <Link key={name} to={to}>
      <span>{createElement(Icon, { size: 18 })}{name}</span><strong>{value}</strong>
    </Link>)}
  </div>;
}

export function Recent({ records, doctor = false, prescriptions = false }) {
  const title = prescriptions ? "Prescriptions" : "Appointments";
  const path = (doctor ? "/doctor/" : "/patient/") + title.toLowerCase();
  const Icon = prescriptions ? FileText : CalendarDays;
  return <section className="card">
    <div className="panel-head">
      <h2>Recent {title.toLowerCase()}</h2>
      <Link to={path} aria-label={"View all "+title.toLowerCase()}>View all <ArrowRight size={15}/></Link>
    </div>
    {!records.length && <div className="empty-state">
      <div className="empty-state-icon"><Icon size={22}/></div>
      <h3>No {title.toLowerCase()} yet</h3>
      <p>{prescriptions ? "Your doctor’s prescriptions will appear here." : doctor ? "New visit requests will appear here." : "Book an appointment to get started."}</p>
    </div>}
    {records.map(item => {
      const person = doctor ? item.patient?.name : item.doctor?.name;
      const date = prescriptions ? formatDateTime(item.createdAt) : formatAppointmentTime(item.date);
      return <div className="record-row" key={item.id}>
        <span className="avatar avatar-sm">{prescriptions ? <Icon size={17}/> : person?.replace(/^Dr\.\s*/i,"")[0]}</span>
        <div><strong>{prescriptions ? item.diagnosis : person}</strong>
          <small>{prescriptions ? person : doctor ? item.reason : date}</small>
          {prescriptions && <small>{date} · {item.medicines?.length ?? 0} {item.medicines?.length === 1 ? "medicine" : "medicines"}</small>}
        </div>
        {doctor && <time>{date}</time>}
        {!prescriptions && <span className={"status-badge "+getStatusColor(item.status)}>{item.status === "RESCHEDULED" ? (doctor ? "Awaiting choice" : "Choose a time") : item.status?.toLowerCase()}</span>}
      </div>;
    })}
  </section>;
}
