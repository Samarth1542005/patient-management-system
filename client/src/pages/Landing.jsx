import { createElement } from "react";
import SchedulePreview from "./SchedulePreview";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, ClipboardList, Stethoscope } from "lucide-react";
import Brand from "../components/shared/Brand";
import ThemeToggle from "../components/shared/ThemeToggle";
import useAuthStore from "../store/authStore";
import "./public.css";

const features = [
  [CalendarDays, "Appointments", "Request a visit with your doctor and check when it’s confirmed."],
  [ClipboardList, "Health records", "Find past prescriptions, medical history and vital signs in one place."],
  [Stethoscope, "Clinical workspace", "Review patient records, manage your schedule and write prescriptions."],
];

export default function Landing() {
  const { isAuthenticated, user } = useAuthStore();
  const dashboard = user?.role === "DOCTOR" ? "/doctor/dashboard" : "/patient/dashboard";
  return <div className="public-site">
    <header className="public-header">
      <Brand />
      <nav aria-label="Main">
        <a href="#features">Features</a>
        <a href="#patients">For patients</a>
        <a href="#doctors">For doctors</a>
      </nav>
      <div className="actions">
        <ThemeToggle />
        {isAuthenticated ? <Link className="btn btn-primary" to={dashboard}>Dashboard</Link> : <>
          <Link className="signin-link" to="/login">Sign in</Link>
          <Link className="btn btn-primary" to="/signup">Create account</Link>
        </>}
      </div>
    </header>
    <main>
      <section className="hero">
        <div>
          <p className="eyebrow">Patient &amp; doctor portal</p>
          <h1>Stay connected<br />to <em>your care.</em></h1>
          <p className="hero-copy">Book visits, keep track of prescriptions and review your health records with MediCare.</p>
          <div className="actions">
            <Link className="btn btn-primary" to={isAuthenticated ? dashboard : "/signup"}>
              {isAuthenticated ? "Open dashboard" : "Get started"} <ArrowRight size={18} />
            </Link>
            {!isAuthenticated && <Link className="btn btn-outline" to="/login">Sign in</Link>}
          </div>
        </div>
        <SchedulePreview />
      </section>
      <section id="features" className="features" aria-label="Features">
        {features.map(([Icon, title, copy]) => <article key={title}>
          {createElement(Icon, { size: 26 })}<h2>{title}</h2><p>{copy}</p>
        </article>)}
      </section>
      <section className="audiences" aria-label="Using MediCare">
        <article id="patients">
          <h2>For patients</h2>
          <p>Choose a doctor, request a time and check your appointment status. After your visit, you can download your prescription and review your history.</p>
          <Link to={isAuthenticated ? dashboard : "/signup"} state={{ role: "PATIENT" }}>{isAuthenticated ? "Open dashboard" : "Join as a patient"} <ArrowRight size={16}/></Link>
        </article>
        <article id="doctors">
          <h2>For doctors</h2>
          <p>Manage visit requests and propose new times. Open a patient’s record to add vital signs, document conditions and prepare prescriptions.</p>
          <Link to={isAuthenticated ? dashboard : "/signup"} state={{ role: "DOCTOR" }}>{isAuthenticated ? "Open dashboard" : "Join as a doctor"} <ArrowRight size={16}/></Link>
        </article>
      </section>
    </main>
    <footer><Brand /><a href="#root">Back to top ↑</a></footer>
  </div>;
}
