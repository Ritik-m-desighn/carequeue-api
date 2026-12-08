import { useCallback, useEffect, useRef, useState } from "react";
import { Activity, Check, Clock3, HeartPulse, LogOut, RefreshCw, Stethoscope, UserRound, UserX, CalendarOff, CalendarPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { doctorService } from "../services/doctorService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./doctor-dashboard.css";

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function timeLabel(value) {
  if (!value) return "Time unavailable";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

export default function DoctorDashboard() {
  const { user, logout } = useAuth();
  const { socket } = useRealtime();
  const [date, setDate] = useState(localDate);
  const [summary, setSummary] = useState(null);
  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const realtimeRefresh = useRef(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [nextSummary, nextQueue] = await Promise.all([
        doctorService.getDashboard(), doctorService.getQueue(date),
      ]);
      setSummary(nextSummary); setQueue(nextQueue);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, [date]);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  useEffect(() => {
    if (!socket) return undefined;
    const refreshQueue = (event) => {
      if (event?.date && event.date !== date) return;
      clearTimeout(realtimeRefresh.current);
      realtimeRefresh.current = setTimeout(() => loadDashboard(false), 100);
    };
    socket.on("queueUpdated", refreshQueue);
    socket.on("bookingCreated", refreshQueue);
    socket.on("bookingCancelled", refreshQueue);
    socket.on("bookingStatusUpdated", refreshQueue);
    return () => {
      clearTimeout(realtimeRefresh.current);
      socket.off("queueUpdated", refreshQueue);
      socket.off("bookingCreated", refreshQueue);
      socket.off("bookingCancelled", refreshQueue);
      socket.off("bookingStatusUpdated", refreshQueue);
    };
  }, [socket, date, loadDashboard]);

  async function updateStatus(appointment, status) {
    setBusyId(appointment._id); setError(""); setNotice("");
    try {
      await doctorService.updateAppointmentStatus(appointment._id, status);
      setNotice(status === "completed" ? `Token #${appointment.tokenNumber} marked complete. Queue advanced.` : `Token #${appointment.tokenNumber} marked as no-show. Queue advanced.`);
      await loadDashboard();
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusyId(""); }
  }

  const today = localDate();
  const current = queue?.queue?.find((appointment) => appointment.tokenNumber === queue.currentTokenNumber);
  const canManageQueue = date === today;

  return <main className="doctor-shell">
    <header className="workspace-nav"><Link className="doctor-brand" to="/doctor"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>DOCTOR</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="doctor-content">
      <section className="doctor-welcome"><div><span className="eyebrow">DOCTOR WORKSPACE</span><h1>Your clinic day, in view.</h1><p>Welcome, {user?.name?.replace(/^(dr\.?\s*)+/i, "") || "Doctor"}. Review the queue and manage today’s visits.</p></div><div className="doctor-header-actions"><Link className="doctor-profile-link" to="/doctor/availability"><CalendarPlus size={14} /> My availability</Link><Link className="doctor-profile-link" to="/doctor/appointments">All appointments</Link><Link className="doctor-profile-link" to="/doctor/leave"><CalendarOff size={14} /> Request leave</Link><Link className="doctor-profile-link" to="/doctor/profile">Edit profile</Link><button className="doctor-refresh" onClick={loadDashboard} disabled={loading}><RefreshCw size={15} /> Refresh</button></div></section>
      {error && <div className="doctor-message doctor-error" role="alert"><span>{error}</span><button onClick={loadDashboard}>Try again</button></div>}
      {notice && <div className="doctor-message doctor-notice" role="status">{notice}</div>}
      <section className="doctor-stats" aria-label="Appointment statistics">
        <article><span><Activity size={18} /></span><div><small>TOTAL APPOINTMENTS</small><strong>{loading ? "—" : summary?.totalAppointments ?? 0}</strong></div></article>
        <article><span><Clock3 size={18} /></span><div><small>TODAY’S APPOINTMENTS</small><strong>{loading ? "—" : summary?.todayAppointments ?? 0}</strong></div></article>
        <article><span><Check size={18} /></span><div><small>COMPLETED</small><strong>{loading ? "—" : summary?.completedAppointments ?? 0}</strong></div></article>
      </section>
      <section className="doctor-queue-panel">
        <div className="doctor-queue-heading"><div><span className="eyebrow">PATIENT QUEUE</span><h2>Appointments</h2><p>Mark the current patient complete or as a no-show to advance the queue.</p></div><label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label></div>
        {loading ? <div className="doctor-empty"><span className="spinner" />Loading appointments…</div> : queue?.queue?.length ? <>
          <div className="doctor-current-turn"><span className="current-token">#{queue.currentTokenNumber}</span><div><small>CURRENT QUEUE TOKEN</small><strong>{current?.customerId?.name ? `${current.customerId.name} is up next` : current ? "Current patient is ready" : "No patient at this token yet"}</strong></div><span className="waiting-count">{queue.totalWaiting} waiting</span></div>
          <div className="doctor-appointment-list">{queue.queue.map((appointment) => {
            const isCurrent = appointment.tokenNumber === queue.currentTokenNumber;
            return <article className={`doctor-appointment ${isCurrent ? "is-current" : ""}`} key={appointment._id}>
              <span className="patient-token">#{appointment.tokenNumber}</span><div className="patient-details"><strong>{appointment.customerId?.name || "Patient"}</strong><span><UserRound size={13} /> {appointment.customerId?.email || "Contact unavailable"}</span><span><Clock3 size={13} /> {timeLabel(appointment.slotId?.startTime)}{appointment.slotId?.endTime ? ` – ${timeLabel(appointment.slotId.endTime)}` : ""}</span></div>
              <span className={`queue-state ${isCurrent ? "queue-state-current" : ""}`}>{isCurrent ? "Current" : "Waiting"}</span>
              {isCurrent && <div className="patient-actions"><button className="complete-patient" disabled={!canManageQueue || !!busyId} onClick={() => updateStatus(appointment, "completed")}><Check size={14} />{busyId === appointment._id ? "Saving…" : "Complete visit"}</button><button className="no-show-patient" disabled={!canManageQueue || !!busyId} onClick={() => updateStatus(appointment, "no_show")}><UserX size={14} /> No-show</button></div>}
            </article>;
          })}</div>
          {!canManageQueue && <p className="queue-action-note">Queue actions are available only for today’s appointments.</p>}
        </> : <div className="doctor-empty"><span className="doctor-empty-icon"><Stethoscope size={22} /></span><h3>No confirmed appointments</h3><p>There are no patients in the queue for this date.</p></div>}
      </section>
    </div>
  </main>;
}
