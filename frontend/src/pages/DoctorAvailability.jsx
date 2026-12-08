import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, Check, Clock3, HeartPulse, LogOut, Plus, RefreshCw, ToggleLeft, ToggleRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { doctorService } from "../services/doctorService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { getClinicDate } from "../utils/date.js";
import "./doctor-availability.css";

function todayValue(timeZone) {
  return getClinicDate(new Date(), timeZone);
}

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function timeLabel(value) {
  if (!value) return "–";
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hour, minute));
}

export default function DoctorAvailability() {
  const { logout } = useAuth();
  const { socket } = useRealtime();
  const [slots, setSlots] = useState([]);
  const [timeZone, setTimeZone] = useState("Asia/Kolkata");
  const [dateFilter, setDateFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalMode, setModalMode] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ date: "", startTime: "", endTime: "", capacity: "1" });

  const loadSlots = useCallback(async () => {
    setLoading(true); setError("");
    try { setSlots(await doctorService.getMySlots()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadSlots(); }, [loadSlots]);

  useEffect(() => {
    doctorService.getProfile().then((doctor) => setTimeZone(doctor.timeZone || "Asia/Kolkata")).catch(() => {});
  }, []);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadSlots();
    socket.on("slotUpdated", refresh);
    return () => socket.off("slotUpdated", refresh);
  }, [socket, loadSlots]);

  const filteredSlots = useMemo(() => slots.filter((slot) => !dateFilter || slot.date === dateFilter), [slots, dateFilter]);

  function openCreate() {
    setEditing(null); setModalMode("create"); setError(""); setNotice("");
    setForm({ date: todayValue(timeZone), startTime: "", endTime: "", capacity: "1" });
  }
  function openEdit(slot) {
    setEditing(slot); setModalMode("edit"); setError(""); setNotice("");
    setForm({ date: slot.date, startTime: slot.startTime, endTime: slot.endTime, capacity: String(slot.capacity) });
  }
  function closeModal() { setModalMode(null); setEditing(null); setError(""); }
  function changeField(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); }

  async function saveSlot(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    if (form.startTime >= form.endTime) { setError("The end time must be after the start time."); setSaving(false); return; }
    const capacity = Number(form.capacity);
    if (!Number.isInteger(capacity) || capacity < Math.max(1, editing?.bookedCount || 0)) {
      setError(`Capacity must be a whole number and cannot be below current bookings (${editing?.bookedCount || 0}).`); setSaving(false); return;
    }
    try {
      if (modalMode === "create") {
        await doctorService.createMySlot({ ...form, capacity });
        setNotice("Your appointment time is now open for customer bookings.");
      } else {
        await doctorService.updateMySlot(editing._id, { startTime: form.startTime, endTime: form.endTime, capacity });
        setNotice("Your appointment time has been updated.");
      }
      closeModal(); await loadSlots();
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setSaving(false); }
  }

  async function toggleSlot(slot) {
    const isActive = !slot.isActive;
    setBusyId(slot._id); setError(""); setNotice("");
    try {
      await doctorService.updateMySlot(slot._id, { isActive });
      setSlots((current) => current.map((item) => item._id === slot._id ? { ...item, isActive } : item));
      setNotice(`Appointment time ${isActive ? "enabled" : "disabled"}.`);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusyId(""); }
  }

  return <main className="doctor-availability-shell">
    <header className="workspace-nav"><Link className="doctor-brand" to="/doctor"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>DOCTOR</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="doctor-availability-content"><Link className="profile-back" to="/doctor"><ArrowLeft size={15} /> Back to dashboard</Link>
      <section className="doctor-availability-panel"><div className="availability-heading"><div><span className="eyebrow">DOCTOR WORKSPACE</span><h1>My availability</h1><p>Set the dates and times patients can book with you. Your changes apply only to your schedule.</p></div><div className="availability-actions"><button className="doctor-refresh" onClick={loadSlots} disabled={loading}><RefreshCw size={14} /> Refresh</button><button className="availability-add-button" onClick={openCreate}><Plus size={15} /> Add time</button></div></div>
        {error && !modalMode && <div className="availability-message availability-error" role="alert"><span>{error}</span><button onClick={loadSlots}>Try again</button></div>}{notice && !modalMode && <div className="availability-message availability-notice" role="status"><Check size={14} />{notice}</div>}
        <div className="availability-filter"><label>Date<input type="date" value={dateFilter} onChange={(event) => setDateFilter(event.target.value)} /></label>{dateFilter && <button onClick={() => setDateFilter("")}>Clear date</button>}<span>{loading ? "Loading…" : `${filteredSlots.length} appointment times`}</span></div>
        {loading ? <div className="availability-empty">Loading your schedule…</div> : filteredSlots.length ? <div className="doctor-slot-list">{filteredSlots.map((slot) => <article className="doctor-slot-row" key={slot._id}><span className="doctor-slot-icon"><CalendarDays size={17} /></span><div className="doctor-slot-main"><strong>{dateLabel(slot.date)}</strong><span><Clock3 size={13} /> {timeLabel(slot.startTime)} – {timeLabel(slot.endTime)}</span><small>{slot.bookedCount} of {slot.capacity} patient places booked</small></div><span className={`doctor-slot-badge ${slot.isActive ? "doctor-slot-enabled" : "doctor-slot-disabled"}`}>{slot.isActive ? "Open" : "Disabled"}</span><div className="doctor-slot-actions"><button className="edit-doctor-slot" onClick={() => openEdit(slot)}>Edit time</button><button className="toggle-doctor-slot" disabled={busyId === slot._id} onClick={() => toggleSlot(slot)}>{slot.isActive ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}{busyId === slot._id ? "Saving…" : slot.isActive ? "Close bookings" : "Open bookings"}</button></div></article>)}</div> : <div className="availability-empty"><span className="doctor-slot-icon"><CalendarDays size={18} /></span><h2>{slots.length ? "No times on this date" : "No availability set"}</h2><p>{slots.length ? "Choose another date or clear the date filter." : "Add a date and time so customers can book an appointment with you."}</p><button className="availability-add-button" onClick={openCreate}><Plus size={14} /> Add appointment time</button></div>}
      </section>
    </div>
    {modalMode && <div className="availability-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeModal(); }}><section className="availability-modal" role="dialog" aria-modal="true" aria-labelledby="availability-modal-title"><div className="availability-modal-heading"><div><span className="eyebrow">YOUR APPOINTMENT SCHEDULE</span><h2 id="availability-modal-title">{modalMode === "create" ? "Add appointment time" : "Edit appointment time"}</h2></div><button className="availability-modal-close" onClick={closeModal} aria-label="Close"><X size={18} /></button></div>{error && <div className="availability-message availability-error" role="alert">{error}</div>}<form className="availability-form" onSubmit={saveSlot}>
      {modalMode === "create" ? <label className="availability-full-width">Date<input type="date" name="date" min={todayValue(timeZone)} value={form.date} onChange={changeField} required /></label> : <div className="availability-edit-summary"><strong>{dateLabel(editing.date)}</strong><span>{editing.bookedCount} currently booked</span></div>}
      <label>Start time<input type="time" name="startTime" value={form.startTime} onChange={changeField} required /></label><label>End time<input type="time" name="endTime" value={form.endTime} onChange={changeField} required /></label><label className="availability-full-width">Patient capacity<input type="number" name="capacity" min={Math.max(1, editing?.bookedCount || 0)} step="1" value={form.capacity} onChange={changeField} required /><small>Maximum number of patients who can book this time.</small></label>
      <div className="availability-modal-footer"><button type="button" className="availability-cancel" onClick={closeModal}>Cancel</button><button type="submit" className="availability-add-button" disabled={saving}><Check size={14} />{saving ? "Saving…" : modalMode === "create" ? "Add time" : "Save changes"}</button></div>
    </form></section></div>}
  </main>;
}
