import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CalendarClock, Check, ClipboardList, Clock3, MapPin, RefreshCw, Stethoscope, Waypoints, X } from "lucide-react";
import { Link } from "react-router-dom";
import { customerService } from "../services/customerService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./my-appointments.css";
import QueueTracker from "./QueueTracker.jsx";
import "./queue-actions.css";
import "./reschedule-actions.css";

function formatDate(value) {
  if (!value) return "Date unavailable";
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
}

function formatTime(value) {
  if (!value) return "Time unavailable";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
    .format(new Date(2000, 0, 1, hour, minute));
}

const statusLabels = {
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export default function MyAppointments() {
  const { socket } = useRealtime();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedQueueId, setExpandedQueueId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [notice, setNotice] = useState("");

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

  async function confirmCancellation() {
    if (!cancelTarget) return;
    setCancelBusy(true);
    setCancelError("");
    try {
      const result = await customerService.cancelBooking(cancelTarget._id);
      setNotice(result.message || "Appointment cancelled successfully.");
      setCancelTarget(null);
      setExpandedQueueId(null);
      await loadAppointments();
    } catch (requestError) {
      setCancelError(getApiError(requestError));
    } finally {
      setCancelBusy(false);
    }
  }

  return <main className="appointments-shell">
    <header className="workspace-nav">
      <Link className="brand brand-link" to="/customer"><span className="brand-mark"><Stethoscope size={20} /></span> CareQueue</Link>
      <Link className="back-link" to="/customer"><ArrowLeft size={16} /> Dashboard</Link>
    </header>
    <div className="appointments-content">
      <div className="appointments-heading">
        <div><span className="eyebrow">CUSTOMER · YOUR CARE</span><h1>My appointments</h1><p>Review your bookings, appointment times, and queue tokens.</p></div>
        <button className="refresh-appointments" onClick={loadAppointments} disabled={loading}><RefreshCw size={15} className={loading ? "refresh-spinning" : ""} /> Refresh</button>
      </div>

      {notice && <div className="appointments-notice" role="status"><Check size={16} /><span>{notice}</span><button onClick={() => setNotice("")} aria-label="Dismiss message"><X size={15} /></button></div>}

      {error && <div className="appointments-error" role="alert"><span>{error}</span><button onClick={loadAppointments}>Try again</button></div>}

      {loading ? <div className="appointments-state"><span className="spinner" />Loading your appointments…</div> : !error && appointments.length === 0 ? <section className="appointments-empty"><span className="appointments-empty-icon"><ClipboardList size={24} /></span><h2>No appointments yet</h2><p>When you book with a doctor, your appointment and queue token will appear here.</p><Link className="primary-button" to="/customer/book">Find an appointment</Link></section> : !error && <>
        <div className="appointments-summary"><span><strong>{appointments.length}</strong> {appointments.length === 1 ? "appointment" : "appointments"}</span><span>Sorted by most recent booking</span></div>
        <div className="appointment-list">
          {appointments.map((appointment) => {
            const doctor = appointment.doctorId || {};
            const slot = appointment.slotId || {};
            const status = appointment.status || "confirmed";
            return <article className="appointment-card" key={appointment._id}>
              <div className="appointment-card-top"><div className="appointment-doctor"><span className="appointment-avatar"><Stethoscope size={19} /></span><div><span className="card-label">DOCTOR</span><h2>Dr. {doctor.name || "Doctor"}</h2><p>{doctor.specialization || "Healthcare provider"}</p></div></div><span className={`appointment-status status-${status}`}>{statusLabels[status] || status.replaceAll("_", " ")}</span></div>
              <div className="appointment-details">
                <div className="appointment-detail"><CalendarDays size={16} /><span><small>DATE</small><strong>{formatDate(appointment.appointmentDate)}</strong></span></div>
                <div className="appointment-detail"><Clock3 size={16} /><span><small>TIME</small><strong>{formatTime(slot.startTime)}{slot.endTime ? ` – ${formatTime(slot.endTime)}` : ""}</strong></span></div>
                <div className="appointment-detail"><MapPin size={16} /><span><small>CLINIC</small><strong>{doctor.clinicName || "Clinic details unavailable"}</strong></span></div>
              </div>
              <div className="appointment-token"><span>QUEUE TOKEN</span><strong>#{appointment.tokenNumber}</strong><small>Keep this number for your visit</small>{status === "confirmed" && <div className="appointment-actions"><button className="track-queue-button" aria-expanded={expandedQueueId === appointment._id} onClick={() => setExpandedQueueId(expandedQueueId === appointment._id ? null : appointment._id)}><Waypoints size={14} />{expandedQueueId === appointment._id ? "Hide queue" : "Track queue"}</button><Link className="reschedule-appointment-button" to={`/customer/appointments/${appointment._id}/reschedule`}><CalendarClock size={14} />Reschedule</Link><button className="cancel-appointment-button" onClick={() => { setCancelError(""); setCancelTarget(appointment); }}>Cancel appointment</button></div>}</div>
              {status === "confirmed" && expandedQueueId === appointment._id && <QueueTracker bookingId={appointment._id} />}
            </article>;
          })}
        </div>
      </>}
    </div>
    {cancelTarget && <div className="cancel-dialog-backdrop"><section className="cancel-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-dialog-title" aria-describedby="cancel-dialog-description">
      <button className="cancel-dialog-close" onClick={() => setCancelTarget(null)} disabled={cancelBusy} aria-label="Close dialog"><X size={18} /></button>
      <span className="cancel-dialog-icon"><X size={20} /></span>
      <span className="eyebrow">APPOINTMENT CHANGE</span>
      <h2 id="cancel-dialog-title">Cancel this appointment?</h2>
      <p id="cancel-dialog-description">Your appointment with Dr. {cancelTarget.doctorId?.name || "your doctor"} on {formatDate(cancelTarget.appointmentDate)} at {formatTime(cancelTarget.slotId?.startTime)} will be cancelled. This place will become available to another patient.</p>
      {cancelError && <div className="cancel-dialog-error" role="alert">{cancelError}</div>}
      <div className="cancel-dialog-actions"><button className="keep-appointment-button" onClick={() => setCancelTarget(null)} disabled={cancelBusy}>Keep appointment</button><button className="confirm-cancel-button" onClick={confirmCancellation} disabled={cancelBusy}>{cancelBusy ? "Cancelling…" : "Confirm cancellation"}</button></div>
    </section></div>}
  </main>;
}
