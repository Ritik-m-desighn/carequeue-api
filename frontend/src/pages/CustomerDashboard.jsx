import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, ArrowRight, CalendarCheck, CalendarDays, CalendarPlus, CheckCircle2, Clock3, HeartPulse, LogOut, RefreshCw, Search, Stethoscope } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { customerService } from "../services/customerService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { getClinicDate } from "../utils/date.js";
import "./customer-dashboard.css";

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
}

function formatTime(value) {
  if (!value) return "Time unavailable";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
    .format(new Date(2000, 0, 1, hour, minute));
}

export default function CustomerDashboard() {
  const { socket } = useRealtime();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [doctorSearch, setDoctorSearch] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");
    try { setAppointments(await customerService.getMyBookings()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadAppointments();
    socket.on("bookingUpdated", refresh);
    socket.on("bookingCancelled", refresh);
    socket.on("bookingStatusUpdated", refresh);
    return () => {
      socket.off("bookingUpdated", refresh);
      socket.off("bookingCancelled", refresh);
      socket.off("bookingStatusUpdated", refresh);
    };
  }, [socket, loadAppointments]);

  const upcoming = useMemo(() => appointments
    .filter((appointment) => appointment.status === "confirmed" && appointment.appointmentDate >= getClinicDate(new Date(), appointment.doctorId?.timeZone))
    .sort((a, b) => a.appointmentDate.localeCompare(b.appointmentDate) || (a.slotId?.startTime || "").localeCompare(b.slotId?.startTime || "")), [appointments]);
  const nextAppointment = upcoming[0];
  const completedCount = appointments.filter((appointment) => appointment.status === "completed").length;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const firstName = user?.name?.trim().split(/\s+/)[0] || "there";

  return <main className="customer-dashboard-shell">
    <header className="workspace-nav"><Link className="brand" to="/customer"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="customer-dashboard-content">
      <section className="dashboard-welcome"><div><span className="eyebrow">CUSTOMER DASHBOARD</span><h1>{greeting}, {firstName}</h1><p>Here’s what’s coming up in your care.</p><form className="dashboard-doctor-search" role="search" onSubmit={(event) => { event.preventDefault(); const query = doctorSearch.trim(); navigate(query ? `/customer/book?search=${encodeURIComponent(query)}` : "/customer/book"); }}><Search size={17} /><input type="search" aria-label="Search doctors" placeholder="Search doctors, specialties, or clinics" value={doctorSearch} onChange={(event) => setDoctorSearch(event.target.value)} /><button type="submit">Search</button></form></div><Link className="dashboard-book-button" to="/customer/book"><CalendarPlus size={16} /> Book an appointment</Link></section>

      {error && <div className="dashboard-error" role="alert"><span>{error}</span><button onClick={loadAppointments}><RefreshCw size={14} /> Try again</button></div>}

      <section className="dashboard-stats" aria-label="Appointment summary">
        <article><span className="dashboard-stat-icon"><CalendarDays size={17} /></span><div><small>TOTAL APPOINTMENTS</small><strong>{loading ? "—" : appointments.length}</strong></div></article>
        <article><span className="dashboard-stat-icon"><Clock3 size={17} /></span><div><small>UPCOMING</small><strong>{loading ? "—" : upcoming.length}</strong></div></article>
        <article><span className="dashboard-stat-icon"><CheckCircle2 size={17} /></span><div><small>COMPLETED</small><strong>{loading ? "—" : completedCount}</strong></div></article>
      </section>

      <div className="customer-dashboard-grid">
        <section className="next-appointment-panel">
          <div className="dashboard-section-title"><span className="dashboard-section-icon"><CalendarCheck size={17} /></span><div><span className="eyebrow">YOUR SCHEDULE</span><h2>Next appointment</h2></div></div>
          {loading ? <div className="dashboard-loading"><span className="spinner" />Loading your schedule…</div> : nextAppointment ? <>
            <div className="next-doctor"><span className="dashboard-doctor-icon"><Stethoscope size={20} /></span><div><h3>Dr. {nextAppointment.doctorId?.name || "Doctor"}</h3><p>{nextAppointment.doctorId?.specialization || "Healthcare provider"}</p></div><span className="appointment-status status-confirmed">Confirmed</span></div>
            <div className="next-details"><div><CalendarDays size={16} /><span><small>DATE</small><strong>{formatDate(nextAppointment.appointmentDate)}</strong></span></div><div><Clock3 size={16} /><span><small>TIME</small><strong>{formatTime(nextAppointment.slotId?.startTime)}{nextAppointment.slotId?.endTime ? ` – ${formatTime(nextAppointment.slotId.endTime)}` : ""}</strong></span></div><div><Activity size={16} /><span><small>QUEUE TOKEN</small><strong>#{nextAppointment.tokenNumber}</strong></span></div></div>
            <div className="next-appointment-footer"><span>{nextAppointment.doctorId?.clinicName || "Clinic details unavailable"}</span><Link to="/customer/appointments">View appointment details <ArrowRight size={14} /></Link></div>
          </> : <div className="no-upcoming"><span><CalendarCheck size={22} /></span><h3>No upcoming appointments</h3><p>When you book with a doctor, your next visit will show here.</p><Link to="/customer/book">Find an appointment <ArrowRight size={14} /></Link></div>}
        </section>

        <aside className="dashboard-quick-panel"><span className="eyebrow">QUICK ACTIONS</span><h2>What would you like to do?</h2><Link className="dashboard-action" to="/customer/book"><span className="dashboard-action-icon"><CalendarPlus size={18} /></span><span><strong>Book an appointment</strong><small>Find a doctor and available time</small></span><ArrowRight size={17} /></Link><Link className="dashboard-action" to="/customer/appointments"><span className="dashboard-action-icon"><CalendarDays size={18} /></span><span><strong>My appointments</strong><small>Review bookings and queue tokens</small></span><ArrowRight size={17} /></Link></aside>
      </div>
    </div>
  </main>;
}
