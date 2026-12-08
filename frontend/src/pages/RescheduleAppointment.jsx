import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarClock, CalendarDays, Check, Clock3, RefreshCw, Stethoscope } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { customerService } from "../services/customerService.js";
import { getApiError } from "../services/api.js";
import "./reschedule-appointment.css";

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })
    .format(new Date(`${value}T00:00:00`));
}

function formatTime(value) {
  const [hour, minute] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" })
    .format(new Date(2000, 0, 1, hour, minute));
}

export default function RescheduleAppointment() {
  const { id } = useParams();
  const [appointment, setAppointment] = useState(null);
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const current = await customerService.getBooking(id);
      setAppointment(current);
      if (current.status !== "confirmed") {
        setSlots([]);
        return;
      }
      const available = await customerService.getAvailableSlots(current.doctorId._id);
      setSlots(available.filter((slot) => slot._id !== current.slotId?._id));
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const groupedSlots = useMemo(() => slots.reduce((groups, slot) => {
    (groups[slot.date] ||= []).push(slot);
    return groups;
  }, {}), [slots]);

  async function submit() {
    if (!selectedSlot) return;
    setSaving(true);
    setError("");
    try {
      const updated = await customerService.rescheduleBooking(id, selectedSlot._id);
      setResult({ booking: updated, slot: selectedSlot });
      setAppointment({ ...appointment, ...updated, slotId: selectedSlot });
      setSelectedSlot(null);
    } catch (requestError) {
      setError(getApiError(requestError));
      try {
        const refreshed = await customerService.getAvailableSlots(appointment.doctorId._id);
        setSlots(refreshed.filter((slot) => slot._id !== appointment.slotId?._id));
      } catch { /* keep the booking error visible */ }
    } finally {
      setSaving(false);
    }
  }

  const oldSlot = appointment?.slotId || {};
  const doctor = appointment?.doctorId || {};

  return <main className="reschedule-shell">
    <header className="workspace-nav"><Link className="brand brand-link" to="/customer"><span className="brand-mark"><Stethoscope size={20} /></span> CareQueue</Link><Link className="back-link" to="/customer/appointments"><ArrowLeft size={16} /> My appointments</Link></header>
    <div className="reschedule-content">
      <div className="reschedule-heading"><span className="eyebrow">CUSTOMER · APPOINTMENTS</span><h1>Reschedule appointment</h1><p>Choose another available time with the same doctor.</p></div>

      {error && <div className="reschedule-error" role="alert"><span>{error}</span><button onClick={load}><RefreshCw size={14} /> Try again</button></div>}
      {loading ? <div className="reschedule-state"><span className="spinner" />Loading appointment and available times…</div> : !appointment ? <section className="reschedule-empty"><h2>Appointment not found</h2><p>Return to your appointment list to choose another booking.</p><Link className="primary-button" to="/customer/appointments">My appointments</Link></section> : result ? <section className="reschedule-success"><span className="reschedule-success-icon"><Check size={22} /></span><span className="eyebrow">APPOINTMENT UPDATED</span><h2>Your new time is confirmed.</h2><p>Dr. {doctor.name} · {formatDate(result.booking.appointmentDate)} · {formatTime(result.slot.startTime)}{result.slot.endTime ? ` – ${formatTime(result.slot.endTime)}` : ""}</p><div className="reschedule-new-token"><span>NEW QUEUE TOKEN</span><strong>#{result.booking.tokenNumber}</strong></div><Link className="primary-button" to="/customer/appointments">Back to my appointments</Link></section> : appointment.status !== "confirmed" ? <section className="reschedule-empty"><CalendarClock size={24} /><h2>This appointment can’t be rescheduled</h2><p>Only confirmed appointments can be rescheduled.</p><Link className="primary-button" to="/customer/appointments">My appointments</Link></section> : <>
        <section className="reschedule-current"><div className="reschedule-doctor"><span className="reschedule-avatar"><Stethoscope size={19} /></span><div><small>CURRENT APPOINTMENT</small><strong>Dr. {doctor.name}</strong><span>{doctor.specialization}</span></div></div><div className="reschedule-current-details"><span><CalendarDays size={15} />{formatDate(appointment.appointmentDate)}</span><span><Clock3 size={15} />{formatTime(oldSlot.startTime)}{oldSlot.endTime ? ` – ${formatTime(oldSlot.endTime)}` : ""}</span><span className="reschedule-current-token">Current token #{appointment.tokenNumber}</span></div></section>

        <section className="reschedule-options"><div className="reschedule-section-title"><span className="step-number">01</span><div><h2>Select a new time</h2><p>Only this doctor’s available slots are shown.</p></div></div>
          {slots.length === 0 ? <div className="reschedule-empty"><Clock3 size={22} /><h2>No other times available</h2><p>There are no other available slots with this doctor right now.</p><button className="text-button" onClick={load}><RefreshCw size={14} /> Refresh availability</button></div> : <div className="reschedule-days">{Object.entries(groupedSlots).map(([date, daySlots]) => <div className="reschedule-day" key={date}><h3><CalendarDays size={15} />{formatDate(date)}</h3><div className="reschedule-slot-list">{daySlots.map((slot) => <button key={slot._id} className={`reschedule-slot ${selectedSlot?._id === slot._id ? "selected" : ""}`} onClick={() => setSelectedSlot(slot)}><span><strong>{formatTime(slot.startTime)}</strong><small>Ends {formatTime(slot.endTime)}</small></span>{selectedSlot?._id === slot._id && <Check size={16} />}</button>)}</div></div>)}</div>}
          {selectedSlot && <div className="reschedule-confirm"><div><small>NEW APPOINTMENT</small><strong>{formatDate(selectedSlot.date)} · {formatTime(selectedSlot.startTime)}</strong></div><button className="primary-button" onClick={submit} disabled={saving}>{saving ? "Updating…" : "Confirm new time"}{!saving && <ArrowRight size={16} />}</button></div>}
        </section>
      </>}
    </div>
  </main>;
}
