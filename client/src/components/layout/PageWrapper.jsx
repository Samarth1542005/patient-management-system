import { useRef } from "react";
import { CalendarDays, Menu } from "lucide-react";
import Sidebar from "./Sidebar";
import ThemeToggle from "../shared/ThemeToggle";
import useAuthStore from "../../store/authStore";
import "./portal.css";

export default function PageWrapper({ children, title, subtitle, action }) {
  const drawer = useRef(null);
  const doctor = useAuthStore(s => s.user?.role === "DOCTOR");
  const today = new Date().toLocaleDateString("en-IN", { weekday:"short", day:"numeric", month:"short", year:"numeric" });
  return <div className="portal">
    <Sidebar />
    <dialog className="drawer" ref={drawer} aria-label="Navigation" onClick={e => {
      if (e.target === drawer.current) drawer.current.close();
    }}>
      <Sidebar onClose={() => drawer.current.close()} />
    </dialog>
    <div className="workspace">
      <header className="topline">
        <button className="icon-button menu-button" aria-label="Open menu" onClick={() => drawer.current.showModal()}><Menu size={20}/></button>
        <span>{doctor ? "Doctor" : "Patient"} portal</span>
        <span className="today"><CalendarDays size={16}/>{today}</span>
        <ThemeToggle />
      </header>
      <main>
        <div className="page-heading">
          <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          {action && <div className="page-action">{action}</div>}
        </div>
        {children}
      </main>
    </div>
  </div>;
}
