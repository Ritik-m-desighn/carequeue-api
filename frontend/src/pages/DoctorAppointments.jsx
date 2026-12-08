import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, HeartPulse, LogOut, RefreshCw, Search, Stethoscope, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { doctorService } from "../services/doctorService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./doctor-appointments.css";

const statusOptions = ["all", "confirmed", "completed", "cancelled", "no_show"];

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function timeLabel(value) {
  if (!value) return "Time unavailable";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

export default function DoctorAppointments() {
  const { socket } = useRealtime();
  const { logout } = useAuth();
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true); setError("");
    try { setAppointments(await doctorService.getAppointments()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadAppointments(); }, [loadAppointments]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadAppointments();
    socket.on("bookingCreated", refresh);
    socket.on("bookingCancelled", refresh);
    socket.on("bookingRescheduled", refresh);
    socket.on("bookingStatusUpdated", refresh);
    return () => {
      socket.off("bookingCreated", refresh);
      socket.off("bookingCancelled", refresh);
      socket.off("bookingRescheduled", refresh);
      socket.off("bookingStatusUpdated", refresh);
    };
  }, [socket, loadAppointments]);

  const filteredAppointments = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return appointments.filter((appointment) => {
      const matchesStatus = status === "all" || appointment.status === status;
      const matchesDate = !date || appointment.appointmentDate === date;
      const patientText = `${appointment.customerId?.name || ""} ${appointment.customerId?.email || ""}`.toLocaleLowerCase();
      return matchesStatus && matchesDate && (!search || patientText.includes(search));
    });
  }, [appointments, date, query, status]);

  return <main className="doctor-appointments-shell">
    <header className="workspace-nav"><Link className="doctor-brand" to="/doctor"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>DOCTOR</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="doctor-appointments-content"><Link className="profile-back" to="/doctor"><ArrowLeft size={15} /> Back to dashboard</Link>
      <section className="doctor-appointments-panel"><div className="appointments-page-heading"><div><span className="eyebrow">DOCTOR WORKSPACE</span><h1>All appointments</h1><p>Review your patients, appointment dates, tokens, and visit statuses.</p></div><button className="doctor-refresh" onClick={loadAppointments} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
        {error && <div className="appointments-error" role="alert"><span>{error}</span><button onClick={loadAppointments}>Try again</button></div>}
        <div className="appointments-filters"><label className="appointment-search"><Search size={15} /><input type="search" aria-label="Search patients" placeholder="Search patient name or email" value={query} onChange={(event) => setQuery(event.target.value)} />{query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</label><label className="appointment-filter-label">Status<select value={status} onChange={(event) => setStatus(event.target.value)}>{statusOptions.map((value) => <option key={value} value={value}>{value === "all" ? "All statuses" : value.replace("_", " ").replace(/^\w/, (letter) => letter.toUpperCase())}</option>)}</select></label><label className="appointment-filter-label">Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>{date && <button className="clear-date-filter" onClick={() => setDate("")}>Clear date</button>}</div>
        <div className="appointment-result-count">{loading ? "Loading appointments…" : `${filteredAppointments.length} of ${appointments.length} appointments`}</div>
        {loading ? <div className="appointments-empty"><span className="spinner" />Loading your appointments…</div> : filteredAppointments.length ? <div className="doctor-all-appointments">{filteredAppointments.map((appointment) => <article className="doctor-all-appointment" key={appointment._id}><span className="all-appointment-token">#{appointment.tokenNumber}</span><div className="all-appointment-main"><strong>{appointment.customerId?.name || "Patient"}</strong><small>{appointment.customerId?.email || "Contact unavailable"}</small></div><div className="all-appointment-time"><span><CalendarDays size={14} />{dateLabel(appointment.appointmentDate)}</span><span><Clock3 size={14} />{timeLabel(appointment.slotId?.startTime)}{appointment.slotId?.endTime ? ` – ${timeLabel(appointment.slotId.endTime)}` : ""}</span></div><span className={`all-appointment-status all-status-${appointment.status}`}>{appointment.status.replace("_", " ")}</span></article>)}</div> : <div className="appointments-empty"><span className="appointments-empty-icon"><Stethoscope size={21} /></span><h2>{appointments.length ? "No matching appointments" : "No appointments yet"}</h2><p>{appointments.length ? "Try changing the search or filters." : "Patient bookings will appear here."}</p></div>}
      </section>
    </div>
  </main>;
}
