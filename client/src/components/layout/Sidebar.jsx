import { createElement } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, CalendarDays, FileText, History, LogOut, Activity, ScanLine, UserCircle, X } from "lucide-react";
import useAuthStore from "../../store/authStore";
import { logout } from "../../api/auth";
import Brand from "../shared/Brand";

const core = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["appointments", "Appointments", CalendarDays],
  ["prescriptions", "Prescriptions", FileText],
];
const patient = [
  ["My care", [...core, ["history", "Medical history", History]]],
  ["Health tools", [["symptom-checker", "Symptom checker", Activity], ["report-analyzer", "Report analyzer", ScanLine]]],
  ["Account", [["profile", "My profile", UserCircle]]],
];
const doctor = [["Practice", [core[0], ["patients", "Patients", Users], ...core.slice(1)]]];

export default function Sidebar({ onClose }) {
  const { user, logout: clear } = useAuthStore();
  const navigate = useNavigate();
  const isDoctor = user?.role === "DOCTOR";
  const name = user?.doctor?.name || user?.patient?.name || "User";
  const initials = name.replace(/^Dr\.\s*/i, "").split(/\s+/).slice(0,2).map(word => word[0]).join("");
  async function signOut() {
    try {
      await logout();
    } catch {
      // Clear the local session even when the API cannot be reached.
    } finally {
      clear();
      navigate("/login");
    }
  }
  return <aside className="side">
    <div className="side-head"><Brand />{onClose && <button className="icon-button" aria-label="Close menu" onClick={onClose}><X size={18}/></button>}</div>
    <nav aria-label="Portal">
      {(isDoctor ? doctor : patient).map(([group,links]) => <div key={group}>
        <h2>{group}</h2>
        {links.map(([path,label,Icon]) => <NavLink key={path} onClick={onClose} to={"/"+user?.role.toLowerCase()+"/"+path}>
          {createElement(Icon, { size: 19 })}{label}
        </NavLink>)}
      </div>)}
    </nav>
    <div className="side-user">
      <span className="avatar avatar-sm">{initials}</span>
      <div><strong>{name}</strong><small>{isDoctor ? "Doctor" : "Patient"}</small></div>
      <button className="icon-button" title="Sign out" aria-label="Sign out" onClick={signOut}><LogOut size={17}/></button>
    </div>
  </aside>;
}
