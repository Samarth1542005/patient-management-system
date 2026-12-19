import { useState, useEffect } from "react";
import { CalendarDays, Clock, FileText, Users, ShieldCheck } from "lucide-react";
import PageWrapper from "../../components/layout/PageWrapper";
import { Metrics, Recent } from "../../components/shared/DashboardSections";
import useAuthStore from "../../store/authStore";
import { getDoctorStats, verifyNMC, getMyProfile } from "../../api/doctors";
import { getDoctorAppointments } from "../../api/appointments";

export default function DoctorDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);


  // NMC verification states
  const [isVerified, setIsVerified] = useState(false);
  const [showNMCForm, setShowNMCForm] = useState(false);
  const [nmcNumber, setNmcNumber] = useState("");
  const [nmcLoading, setNmcLoading] = useState(false);
  const [nmcError, setNmcError] = useState("");
  const [nmcSuccess, setNmcSuccess] = useState("");

  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, apptRes, profileRes] = await Promise.all([
          getDoctorStats(),
          getDoctorAppointments(),
          getMyProfile(),
        ]);
        setStats(statsRes.data.data);
        setAppointments(apptRes.data.data.slice(0, 6));
        setIsVerified(profileRes.data.data.isVerified);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleNMCSubmit = async () => {
    if (!nmcNumber.trim()) {
      setNmcError("Please enter your NMC number.");
      return;
    }
    setNmcLoading(true);
    setNmcError("");
    setNmcSuccess("");
    try {
      await verifyNMC(nmcNumber.trim());
      setIsVerified(true);
      setNmcSuccess("Your profile is now verified!");
      setShowNMCForm(false);
    } catch (err) {
      setNmcError(err.response?.data?.message || "Verification failed. Try again.");
    } finally {
      setNmcLoading(false);
    }
  };


  if (loading || failed) return <PageWrapper title="Dashboard">
    {failed ? <p role="alert" className="notice">Couldn’t load the dashboard. Refresh the page to try again.</p>
      : <p role="status">Loading dashboard…</p>}
  </PageWrapper>;

  const firstName = user.doctor?.name?.replace(/^Dr\.\s*/i, "").split(" ")[0];
  return <PageWrapper title={firstName ? "Welcome, Dr. "+firstName : "Dashboard"}
    subtitle="Your practice at a glance"
    action={isVerified && <span className="status-badge bg-green-100"><ShieldCheck size={16}/> Verified</span>}>
    {nmcSuccess && <p className="notice verification" role="status">{nmcSuccess}</p>}
    {!isVerified && <div className="notice verification">
      <div className="actions">
        <p>Verify your profile with your NMC registration number.</p>
        <button className="btn btn-outline" aria-expanded={showNMCForm} onClick={() => setShowNMCForm(!showNMCForm)}>{showNMCForm ? "Cancel" : "Verify profile"}</button>
      </div>
      {showNMCForm && <form className="actions" onSubmit={e => { e.preventDefault(); handleNMCSubmit(); }}>
        <input className="form-input" aria-label="NMC registration number" placeholder="e.g. MH-2019-12345" value={nmcNumber} onChange={e=>setNmcNumber(e.target.value)} />
        <button className="btn btn-primary" disabled={nmcLoading}>{nmcLoading ? "Verifying…" : "Verify number"}</button>
      </form>}
      {nmcError && <p className="notice" role="alert">{nmcError}</p>}
    </div>}
    <Metrics items={[
      ["Patients",stats?.totalPatients ?? 0,Users,"/doctor/patients"],
      ["Pending",stats?.pendingAppointments ?? 0,Clock,"/doctor/appointments?status=PENDING"],
      ["Confirmed",stats?.confirmedAppointments ?? 0,CalendarDays,"/doctor/appointments?status=CONFIRMED"],
      ["Prescriptions",stats?.totalPrescriptions ?? 0,FileText,"/doctor/prescriptions"],
    ]}/>
    <Recent doctor records={appointments}/>
  </PageWrapper>;
}
