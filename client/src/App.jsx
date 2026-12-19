import { lazy, Suspense } from "react";
import Landing from "./pages/Landing";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import useAuthStore from "./store/authStore";

// Auth pages
import Login from "./pages/auth/Login";

import Signup from "./pages/auth/Signup";

import EmailVerificationPending from "./pages/auth/EmailVerificationPending";

// Doctor pages
import DoctorDashboard from "./pages/doctor/Dashboard";
import PatientList from "./pages/doctor/PatientList";
import PatientDetail from "./pages/doctor/PatientDetail";
import DoctorAppointments from "./pages/doctor/Appointments";
import DoctorPrescriptions from "./pages/doctor/Prescriptions";

// Patient pages
import PatientDashboard from "./pages/patient/Dashboard";
import MyAppointments from "./pages/patient/MyAppointments";
import MyPrescriptions from "./pages/patient/MyPrescriptions";
import MyHistory from "./pages/patient/MyHistory";
import SymptomChecker from "./pages/patient/SymptomChecker";
import ReportAnalyzer from "./pages/patient/ReportAnalyzer";
import Profile from "./pages/patient/Profile";

// Load the email callback client only when a recovery or verification page opens.
const PasswordRecovery = lazy(() => import("./pages/auth/PasswordRecovery"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));

// Protected route wrapper
const ProtectedRoute = ({ children, role }) => {
  const { isAuthenticated, user } = useAuthStore();

  const { pathname, search } = useLocation();
  const reviewTimes = pathname === "/patient/appointments" && new URLSearchParams(search).get("status") === "RESCHEDULED";
  if (!isAuthenticated) return <Navigate to="/login" state={{ reviewTimes }} replace />;
  if (role && user?.role !== role) return <Navigate to="/login" replace />;

  return children;
};

function LoginRoute() {
  const { isAuthenticated, user } = useAuthStore();
  const { state } = useLocation();
  if (!isAuthenticated) return <Login />;
  if (user.role === "DOCTOR") return <Navigate to="/doctor/dashboard" replace />;
  return <Navigate to={state?.reviewTimes ? "/patient/appointments?status=RESCHEDULED" : "/patient/dashboard"} replace />;
}

export default function App() {
  const { isAuthenticated, user } = useAuthStore();

  return (
    <BrowserRouter>
      <Suspense fallback={<p className="notice" role="status">Loading account…</p>}>
        <Routes>
          {/* Landing */}
          <Route path="/" element={<Landing />} />

          {/* Public routes */}
          <Route path="/login" element={<LoginRoute />} />
          <Route
            path="/signup"
            element={
              isAuthenticated ? (
                <Navigate to={user?.role === "DOCTOR" ? "/doctor/dashboard" : "/patient/dashboard"} replace />
              ) : (
                <Signup />
              )
            }
          />

          <Route path="/forgot-password" element={<PasswordRecovery key="request" />} />
          <Route path="/reset-password" element={<PasswordRecovery key="reset" resetting />} />
          <Route path="/verify-email-pending" element={<EmailVerificationPending />} />
          <Route path="/verify-email" element={<VerifyEmail />} />

          {/* Doctor routes */}
          <Route path="/doctor/dashboard" element={<ProtectedRoute role="DOCTOR"><DoctorDashboard /></ProtectedRoute>} />
          <Route path="/doctor/patients" element={<ProtectedRoute role="DOCTOR"><PatientList /></ProtectedRoute>} />
          <Route path="/doctor/patients/:id" element={<ProtectedRoute role="DOCTOR"><PatientDetail /></ProtectedRoute>} />
          <Route path="/doctor/appointments" element={<ProtectedRoute role="DOCTOR"><DoctorAppointments /></ProtectedRoute>} />
          <Route path="/doctor/prescriptions" element={<ProtectedRoute role="DOCTOR"><DoctorPrescriptions /></ProtectedRoute>} />

          {/* Patient routes */}
          <Route path="/patient/dashboard" element={<ProtectedRoute role="PATIENT"><PatientDashboard /></ProtectedRoute>} />
          <Route path="/patient/appointments" element={<ProtectedRoute role="PATIENT"><MyAppointments /></ProtectedRoute>} />
          <Route path="/patient/prescriptions" element={<ProtectedRoute role="PATIENT"><MyPrescriptions /></ProtectedRoute>} />
          <Route path="/patient/history" element={<ProtectedRoute role="PATIENT"><MyHistory /></ProtectedRoute>} />
          <Route path="/patient/symptom-checker" element={<ProtectedRoute role="PATIENT"><SymptomChecker /></ProtectedRoute>} />
          <Route path="/patient/report-analyzer" element={<ProtectedRoute role="PATIENT"><ReportAnalyzer /></ProtectedRoute>} />
          <Route path="/patient/profile" element={<ProtectedRoute role="PATIENT"><Profile /></ProtectedRoute>} />

          {/* Default redirect */}
          <Route
            path="*"
            element={
              <Navigate to={isAuthenticated ? (user?.role === "DOCTOR" ? "/doctor/dashboard" : "/patient/dashboard") : "/login"} replace />
            }
          />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
