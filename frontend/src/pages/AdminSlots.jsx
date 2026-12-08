import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Clock3, HeartPulse, LogOut, RefreshCw, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { adminService } from "../services/adminService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { useAutoRefresh } from "../hooks/useAutoRefresh.js";
import "./admin-slots.css";

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function timeLabel(value) {
  if (!value) return "–";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

export default function AdminSlots() {
  const { logout } = useAuth();
  const { socket } = useRealtime();
  const [slots, setSlots] = useState([]);
  const [doctorFilter, setDoctorFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadSlots = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try { setSlots(await adminService.getSlots()); setLastUpdated(new Date()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => { loadSlots(); }, [loadSlots]);
  useAutoRefresh(() => loadSlots(false));

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadSlots(false);
    socket.on("slotUpdated", refresh);
    return () => socket.off("slotUpdated", refresh);
  }, [socket, loadSlots]);

  const doctors = useMemo(() => [...new Map(slots.filter((slot) => slot.doctorId?._id).map((slot) => [slot.doctorId._id, slot.doctorId])).values()].sort((a, b) => a.name.localeCompare(b.name)), [slots]);
  const filteredSlots = useMemo(() => slots.filter((slot) => (doctorFilter === "all" || slot.doctorId?._id === doctorFilter) && (!dateFilter || slot.date === dateFilter)), [slots, doctorFilter, dateFilter]);

  return <main className="admin-slots-shell">
    <header className="workspace-nav"><Link className="admin-brand" to="/admin"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>ADMIN</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="admin-slots-content"><Link className="profile-back" to="/admin"><ArrowLeft size={15} /> Back to overview</Link>
      <section className="admin-slots-panel"><div className="admin-slots-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Appointment slots</h1><p>View doctor schedules and booking capacity. Doctors manage their own availability.</p></div><button className="admin-refresh" onClick={loadSlots} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
        {error && <div className="admin-slots-message admin-slots-error" role="alert"><span>{error}</span><button onClick={loadSlots}>Try again</button></div>}
        <div className="slot-filters"><label>Doctor<select value={doctorFilter} onChange={(event) => setDoctorFilter(event.target.value)}><option value="all">All doctors</option>{doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>{doctor.name}</option>)}</select></label><label>Date<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>{dateFilter && <button className="clear-slot-filter" onClick={() => setDateFilter("")}>Clear date</button>}<span className="slot-count">{loading ? "Loading slots…" : `${filteredSlots.length} slots · Updates every 15 seconds${lastUpdated ? ` · ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(lastUpdated)}` : ""}`}</span></div>
        {loading ? <div className="admin-slots-empty">Loading appointment slots…</div> : filteredSlots.length ? <div className="admin-slot-list">{filteredSlots.map((slot) => <article className="admin-slot-row admin-slot-readonly" key={slot._id}><span className="slot-row-icon"><CalendarDays size={17} /></span><div className="admin-slot-main"><strong>{slot.doctorId?.name ? `Dr. ${slot.doctorId.name}` : "Doctor"}</strong><span>{slot.doctorId?.specialization || "Specialty unavailable"} · {slot.doctorId?.clinicName || "Clinic unavailable"}</span><small><CalendarDays size={13} /> {dateLabel(slot.date)} <Clock3 size={13} /> {timeLabel(slot.startTime)} – {timeLabel(slot.endTime)}</small></div><div className="slot-capacity"><strong>{slot.bookedCount} / {slot.capacity}</strong><small>booked</small></div><span className={`slot-active-badge ${slot.isActive ? "slot-active" : "slot-inactive"}`}>{slot.isActive ? "Enabled" : "Disabled"}</span></article>)}</div> : <div className="admin-slots-empty"><span className="slot-row-icon"><Stethoscope size={18} /></span><h2>{slots.length ? "No slots match these filters" : "No appointment slots yet"}</h2><p>{slots.length ? "Try another doctor or date." : "Doctor schedules will appear here when doctors add their availability."}</p></div>}
      </section>
    </div>
  </main>;
}
