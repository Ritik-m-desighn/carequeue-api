import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, MapPin, Phone, RefreshCw, Search, Stethoscope, X } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { customerService } from "../services/customerService.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { getApiError } from "../services/api.js";
import "./customer-booking.css";
import "./customer-search.css";

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" }).format(new Date(`${value}T00:00:00`));
}

function timeLabel(value) {
  const [hours, minutes] = value.split(":").map(Number);
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(2000, 0, 1, hours, minutes));
}

export default function CustomerBooking() {
  const { socket } = useRealtime();
  const [searchParams] = useSearchParams();
  const [doctors, setDoctors] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [booking, setBooking] = useState(null);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get("search") || "");
  const [specializationFilter, setSpecializationFilter] = useState("all");

  async function loadDoctors() {
    setLoadingDoctors(true); setError("");
    try { setDoctors(await customerService.getDoctors()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoadingDoctors(false); }
  }
  useEffect(() => { loadDoctors(); }, []);

  async function chooseDoctor(doctor) {
    setSelectedDoctor(doctor); setSelectedSlot(null); setBooking(null); setError(""); setLoadingSlots(true);
    try { setSlots(await customerService.getAvailableSlots(doctor._id)); }
    catch (requestError) { setError(getApiError(requestError)); setSlots([]); }
    finally { setLoadingSlots(false); }
  }

  const groupedSlots = useMemo(() => slots.reduce((groups, slot) => {
    (groups[slot.date] ||= []).push(slot);
    return groups;
  }, {}), [slots]);

  const specializations = useMemo(() => [...new Set(doctors
    .map((doctor) => doctor.specialization?.trim())
    .filter(Boolean))].sort((a, b) => a.localeCompare(b)), [doctors]);

  const filteredDoctors = useMemo(() => {
    const query = searchTerm.trim().toLocaleLowerCase();
    return doctors.filter((doctor) => {
      const matchesSpecialization = specializationFilter === "all" || doctor.specialization === specializationFilter;
      const searchableText = [doctor.name, doctor.specialization, doctor.clinicName, doctor.contactNumber]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesSpecialization && (!query || searchableText.includes(query));
    });
  }, [doctors, searchTerm, specializationFilter]);

  useEffect(() => {
    if (selectedDoctor && !filteredDoctors.some((doctor) => doctor._id === selectedDoctor._id)) {
      setSelectedDoctor(null);
      setSelectedSlot(null);
      setSlots([]);
    }
  }, [filteredDoctors, selectedDoctor]);

  useEffect(() => {
    if (!socket || !selectedDoctor) return undefined;
    let active = true;
    const refreshSlots = (event) => {
      if (event.doctorId !== selectedDoctor._id) return;
      customerService.getAvailableSlots(selectedDoctor._id).then((nextSlots) => {
        if (!active) return;
        setSlots(nextSlots);
        setSelectedSlot((current) => current && nextSlots.some((slot) => slot._id === current._id) ? current : null);
      }).catch(() => {});
    };
    socket.on("slotUpdated", refreshSlots);
    return () => {
      active = false;
      socket.off("slotUpdated", refreshSlots);
    };
  }, [socket, selectedDoctor]);

  async function confirmBooking() {
    if (!selectedDoctor || !selectedSlot) return;
    setBookingBusy(true); setError("");
    try {
      const confirmed = await customerService.bookAppointment(selectedDoctor._id, selectedSlot._id);
      setBooking(confirmed); setSelectedSlot(null);
      setSlots(await customerService.getAvailableSlots(selectedDoctor._id));
    } catch (requestError) {
      setError(getApiError(requestError));
      try { setSlots(await customerService.getAvailableSlots(selectedDoctor._id)); } catch { /* retain the booking error */ }
    } finally { setBookingBusy(false); }
  }

  return <main className="booking-shell">
    <header className="workspace-nav"><Link className="brand brand-link" to="/customer"><span className="brand-mark"><Stethoscope size={20} /></span> CareQueue</Link><Link className="back-link" to="/customer"><ArrowLeft size={16} /> Dashboard</Link></header>
    <div className="booking-content">
      <div className="booking-heading"><span className="eyebrow">CUSTOMER · APPOINTMENTS</span><h1>Find your appointment</h1><p>Choose a doctor and an available time that works for you.</p></div>
      {error && <div className="booking-error" role="alert"><span>{error}</span><button onClick={selectedDoctor ? () => chooseDoctor(selectedDoctor) : loadDoctors}><RefreshCw size={14} /> Try again</button></div>}
      {booking && <section className="booking-success" aria-live="polite"><div className="success-check"><Check size={23} /></div><div className="success-copy"><span className="eyebrow">APPOINTMENT CONFIRMED</span><h2>Your appointment is booked.</h2><p>Keep your queue token handy when you arrive.</p></div><div className="token-ticket"><span>QUEUE TOKEN</span><strong>#{booking.tokenNumber}</strong><small>{dateLabel(booking.appointmentDate)}</small></div></section>}
      <div className="booking-grid">
        <section className="doctor-column"><div className="section-heading"><div><span className="step-number">01</span><h2>Choose a doctor</h2></div><span className="result-count">{filteredDoctors.length} of {doctors.length}</span></div>
          {!loadingDoctors && doctors.length > 0 && <div className="doctor-filters"><label className="doctor-search"><Search size={16} /><input type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="Search name, clinic, specialty…" aria-label="Search doctors" />{searchTerm && <button type="button" aria-label="Clear search" onClick={() => setSearchTerm("")}><X size={14} /></button>}</label><label className="specialization-select"><span>Specialty</span><select value={specializationFilter} onChange={(event) => setSpecializationFilter(event.target.value)} aria-label="Filter by specialization"><option value="all">All specialties</option>{specializations.map((specialization) => <option value={specialization} key={specialization}>{specialization}</option>)}</select></label></div>}
          {loadingDoctors ? <div className="booking-state"><span className="spinner" />Finding available doctors…</div> : doctors.length === 0 ? <div className="empty-panel"><Stethoscope size={23} /><h3>No doctors available</h3><p>There are no available doctors right now. Please check again later.</p><button className="text-button" onClick={loadDoctors}><RefreshCw size={14} /> Refresh list</button></div> : filteredDoctors.length === 0 ? <div className="empty-panel"><Search size={23} /><h3>No matching doctors</h3><p>Try a different name, clinic, or specialty.</p><button className="text-button" onClick={() => { setSearchTerm(""); setSpecializationFilter("all"); }}><X size={14} /> Clear filters</button></div> : <div className="doctor-list">{filteredDoctors.map((doctor) => <button key={doctor._id} className={`doctor-card ${selectedDoctor?._id === doctor._id ? "doctor-card-selected" : ""}`} onClick={() => chooseDoctor(doctor)}><span className="doctor-avatar"><Stethoscope size={19} /></span><span className="doctor-info"><strong>Dr. {doctor.name}</strong><small>{doctor.specialization}</small><span className="doctor-meta"><MapPin size={13} /> {doctor.clinicName}</span>{doctor.contactNumber && <span className="doctor-meta"><Phone size={12} /> {doctor.contactNumber}</span>}</span><ArrowRight className="doctor-arrow" size={17} /></button>)}</div>}
        </section>
        <section className="slots-column"><div className="section-heading"><div><span className="step-number">02</span><h2>Choose a time</h2></div></div>
          {!selectedDoctor ? <div className="empty-panel slots-placeholder"><CalendarDays size={23} /><h3>Select a doctor first</h3><p>Available appointment times will appear here.</p></div> : loadingSlots ? <div className="booking-state"><span className="spinner" />Loading available times…</div> : slots.length === 0 ? <div className="empty-panel"><Clock3 size={23} /><h3>No open times found</h3><p>Try another doctor or check back later.</p><button className="text-button" onClick={() => chooseDoctor(selectedDoctor)}><RefreshCw size={14} /> Refresh times</button></div> : <div className="slot-days">{Object.entries(groupedSlots).map(([date, daySlots]) => <div className="slot-day" key={date}><h3><CalendarDays size={15} />{dateLabel(date)}</h3><div className="slot-list">{daySlots.map((slot) => <button key={slot._id} className={`slot-option ${selectedSlot?._id === slot._id ? "slot-option-selected" : ""}`} onClick={() => setSelectedSlot(slot)}><span>{timeLabel(slot.startTime)} <small>– {timeLabel(slot.endTime)}</small></span>{selectedSlot?._id === slot._id && <Check size={15} />}</button>)}</div></div>)}</div>}
          {selectedSlot && <div className="booking-action"><div><span>Selected appointment</span><strong>{dateLabel(selectedSlot.date)} · {timeLabel(selectedSlot.startTime)}</strong></div><button className="primary-button" disabled={bookingBusy} onClick={confirmBooking}>{bookingBusy ? "Booking…" : "Confirm booking"}{!bookingBusy && <ArrowRight size={16} />}</button></div>}
        </section>
      </div>
    </div>
  </main>;
}
