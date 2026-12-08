import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, CalendarDays, Check, Clock3, ClipboardList, HeartPulse, LogOut, RefreshCw, Search, Stethoscope, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { adminService } from "../services/adminService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { useAutoRefresh } from "../hooks/useAutoRefresh.js";
import "./admin-bookings.css";

const statuses = ["all", "confirmed", "completed", "cancelled", "no_show"];

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function timeLabel(value) {
  if (!value) return "Time unavailable";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

export default function AdminBookings() {
  const { logout } = useAuth();
  const { socket } = useRealtime();
  const [bookings, setBookings] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [status, setStatus] = useState("all");
  const [doctorId, setDoctorId] = useState("all");
  const [date, setDate] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const [nextBookings, nextDoctors] = await Promise.all([adminService.getBookings(), adminService.getDoctors()]);
      setBookings(nextBookings); setDoctors(nextDoctors); setLastUpdated(new Date());
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useAutoRefresh(() => loadData(false));

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData(false);
    ["bookingCreated", "bookingCancelled", "bookingUpdated", "bookingStatusUpdated"].forEach((event) => socket.on(event, refresh));
    return () => ["bookingCreated", "bookingCancelled", "bookingUpdated", "bookingStatusUpdated"].forEach((event) => socket.off(event, refresh));
  }, [socket, loadData]);

  const filteredBookings = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return bookings.filter((booking) => {
      const matchesStatus = status === "all" || booking.status === status;
      const matchesDoctor = doctorId === "all" || booking.doctorId?._id === doctorId;
      const matchesDate = !date || booking.appointmentDate === date;
      const searchText = `${booking.customerId?.name || ""} ${booking.customerId?.email || ""} ${booking.doctorId?.name || ""} ${booking.doctorId?.specialization || ""} ${booking.doctorId?.clinicName || ""} ${booking.tokenNumber}`.toLocaleLowerCase();
      return matchesStatus && matchesDoctor && matchesDate && (!search || searchText.includes(search));
    });
  }, [bookings, date, doctorId, query, status]);

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusy(true); setError(""); setNotice("");
    try {
      await adminService.cancelBooking(cancelTarget._id);
      setBookings((current) => current.map((booking) => booking._id === cancelTarget._id ? { ...booking, status: "cancelled" } : booking));
      setNotice(`Booking for ${cancelTarget.customerId?.name || "the patient"} was cancelled. The slot capacity and queue were updated.`);
      setCancelTarget(null);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusy(false); }
  }

  return <main className="admin-bookings-shell">
    <header className="workspace-nav"><Link className="admin-brand" to="/admin"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>ADMIN</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="admin-bookings-content"><Link className="profile-back" to="/admin"><ArrowLeft size={15} /> Back to overview</Link>
      <section className="admin-bookings-panel"><div className="admin-bookings-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Booking management</h1><p>Review appointments across doctors. Confirmed bookings can be cancelled by an admin.</p></div><button className="admin-refresh" onClick={loadData} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
        {error && <div className="admin-bookings-message bookings-error" role="alert"><span>{error}</span><button onClick={loadData}>Try again</button></div>}{notice && <div className="admin-bookings-message bookings-notice" role="status"><Check size={14} />{notice}</div>}
        <div className="booking-filters"><label className="booking-search"><Search size={15} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search patient, doctor, specialty, token…" aria-label="Search bookings" />{query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</label><label>Status<select value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((value) => <option key={value} value={value}>{value === "all" ? "All statuses" : value.replace("_", " ").replace(/^\w/, (letter) => letter.toUpperCase())}</option>)}</select></label><label>Doctor<select value={doctorId} onChange={(event) => setDoctorId(event.target.value)}><option value="all">All doctors</option>{doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>{doctor.name}</option>)}</select></label><label>Date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>{date && <button className="booking-clear-date" onClick={() => setDate("")}>Clear date</button>}</div>
        <div className="booking-result-count">{loading ? "Loading bookings…" : `${filteredBookings.length} of ${bookings.length} bookings · Auto-updates every 15 seconds${lastUpdated ? ` · Updated ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(lastUpdated)}` : ""}`}</div>
        {loading ? <div className="bookings-empty"><span className="spinner" />Loading bookings…</div> : filteredBookings.length ? <div className="admin-booking-list">{filteredBookings.map((booking) => <article className="admin-booking-row" key={booking._id}><span className="booking-token">#{booking.tokenNumber}</span><div className="booking-patient"><strong>{booking.customerId?.name || "Patient"}</strong><small>{booking.customerId?.email || "Email unavailable"}</small></div><div className="booking-doctor"><strong><Stethoscope size={13} /> Dr. {booking.doctorId?.name || "Doctor"}</strong><small>{booking.doctorId?.specialization || "Specialty unavailable"}</small></div><div className="booking-date-time"><span><CalendarDays size={13} />{dateLabel(booking.appointmentDate)}</span><span><Clock3 size={13} />{timeLabel(booking.slotId?.startTime)}{booking.slotId?.endTime ? ` – ${timeLabel(booking.slotId.endTime)}` : ""}</span></div><span className={`booking-status booking-status-${booking.status}`}>{booking.status.replace("_", " ")}</span>{booking.status === "confirmed" && <button className="cancel-booking-button" onClick={() => setCancelTarget(booking)}>Cancel booking</button>}</article>)}</div> : <div className="bookings-empty"><span className="bookings-empty-icon"><ClipboardList size={20} /></span><h2>{bookings.length ? "No matching bookings" : "No bookings yet"}</h2><p>{bookings.length ? "Try changing the filters or search terms." : "Customer appointments will appear here."}</p></div>}
      </section>
    </div>
    {cancelTarget && <div className="cancel-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setCancelTarget(null); }}><section className="cancel-booking-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-booking-title"><span className="cancel-warning-icon"><AlertTriangle size={20} /></span><h2 id="cancel-booking-title">Cancel this appointment?</h2><p>Cancel {cancelTarget.customerId?.name || "this patient’s"} booking with Dr. {cancelTarget.doctorId?.name || "the doctor"} on {dateLabel(cancelTarget.appointmentDate)}? The slot place will be released and the queue recalculated.</p><div className="cancel-modal-actions"><button className="cancel-keep-button" onClick={() => setCancelTarget(null)} disabled={busy}>Keep booking</button><button className="cancel-confirm-button" onClick={confirmCancel} disabled={busy}>{busy ? "Cancelling…" : "Cancel appointment"}</button></div></section></div>}
  </main>;
}
