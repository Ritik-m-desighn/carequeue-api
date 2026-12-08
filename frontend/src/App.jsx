import { Navigate, Route, Routes } from "react-router-dom";
import AuthPage from "./pages/AuthPage.jsx";
import RoleHome from "./pages/RoleHome.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import CustomerBooking from "./pages/CustomerBooking.jsx";
import MyAppointments from "./pages/MyAppointments.jsx";
import RescheduleAppointment from "./pages/RescheduleAppointment.jsx";
import CustomerDashboard from "./pages/CustomerDashboard.jsx";
import DoctorDashboard from "./pages/DoctorDashboard.jsx";
import DoctorProfile from "./pages/DoctorProfile.jsx";
import DoctorLeave from "./pages/DoctorLeave.jsx";
import DoctorAppointments from "./pages/DoctorAppointments.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import AdminDoctors from "./pages/AdminDoctors.jsx";
import AdminSlots from "./pages/AdminSlots.jsx";
import AdminBookings from "./pages/AdminBookings.jsx";
import AdminLeaves from "./pages/AdminLeaves.jsx";
import DoctorAvailability from "./pages/DoctorAvailability.jsx";
import PasswordRecovery from "./pages/PasswordRecovery.jsx";
import NotificationCenter from "./components/NotificationCenter.jsx";
import { RealtimeProvider } from "./context/RealtimeContext.jsx";

function Landing() {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-loading">Loading CareQueue…</div>;
  return <Navigate to={user ? `/${user.role}` : "/login"} replace />;
}

export default function App() {
  return (
    <RealtimeProvider>
    <>
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route path="/forgot-password" element={<PasswordRecovery mode="request" />} />
      <Route path="/reset-password" element={<PasswordRecovery mode="reset" />} />
      <Route element={<ProtectedRoute allowedRole="customer" />}>
        <Route path="/customer" element={<CustomerDashboard />} />
        <Route path="/customer/book" element={<CustomerBooking />} />
        <Route path="/customer/appointments" element={<MyAppointments />} />
        <Route path="/customer/appointments/:id/reschedule" element={<RescheduleAppointment />} />
      </Route>
      <Route element={<ProtectedRoute allowedRole="doctor" />}>
        <Route path="/doctor" element={<DoctorDashboard />} />
        <Route path="/doctor/profile" element={<DoctorProfile />} />
        <Route path="/doctor/leave" element={<DoctorLeave />} />
        <Route path="/doctor/appointments" element={<DoctorAppointments />} />
        <Route path="/doctor/availability" element={<DoctorAvailability />} />
      </Route>
      <Route element={<ProtectedRoute allowedRole="admin" />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/doctors" element={<AdminDoctors />} />
        <Route path="/admin/slots" element={<AdminSlots />} />
        <Route path="/admin/bookings" element={<AdminBookings />} />
        <Route path="/admin/leaves" element={<AdminLeaves />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    <NotificationCenter />
    </>
    </RealtimeProvider>
  );
}
