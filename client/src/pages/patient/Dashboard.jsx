import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CalendarDays, Clock, FileText, Plus } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { Metrics, Recent } from "../../components/shared/DashboardSections";
import useAuthStore from "../../store/authStore";
import { getMyAppointments } from "../../api/appointments";
import { getMyPrescriptions } from "../../api/prescriptions";

export default function PatientDashboard() {
  const { user } = useAuthStore();
  const [appointments, setAppointments] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);


  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [apptRes, prescRes] = await Promise.all([
          getMyAppointments(),
          getMyPrescriptions(),
        ]);
        setAppointments(apptRes.data.data);
        setPrescriptions(prescRes.data.data);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);


  if (loading || failed) return <PageWrapper title="Dashboard">
    {failed ? <p role="alert" className="notice">Couldn’t load the dashboard. Refresh the page to try again.</p>
      : <p role="status">Loading dashboard…</p>}
  </PageWrapper>;

  const pending = appointments.filter(a => a.status === "PENDING").length;
  const needsTime = appointments.some(a => a.status === "RESCHEDULED");
  const firstName = user.patient?.name?.split(" ")[0];
  return <PageWrapper title={firstName ? "Welcome, "+firstName : "Dashboard"}
    subtitle="Your appointments and prescriptions at a glance"
    action={<Link className="btn btn-primary" to="/patient/appointments" state={{ book:true }}><Plus size={17}/> Book appointment</Link>}>
    {needsTime && <p className="notice filter-note">Your doctor suggested a different appointment time.{" "}
      <Link to="/patient/appointments?status=RESCHEDULED"><strong>Review times</strong></Link>
    </p>}
    <Metrics items={[
      ["Appointments",appointments.length,CalendarDays,"/patient/appointments"],
      ["Pending",pending,Clock,"/patient/appointments?status=PENDING"],
      ["Prescriptions",prescriptions.length,FileText,"/patient/prescriptions"],
    ]}/>
    <div className="dashboard-grid">
      <Recent records={appointments.slice(0,4)}/>
      <Recent prescriptions records={prescriptions.slice(0,4)}/>
    </div>
  </PageWrapper>;
}
