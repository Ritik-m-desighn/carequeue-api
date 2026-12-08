import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, Edit3, HeartPulse, LogOut, Plus, RefreshCw, Search, Stethoscope, ToggleLeft, ToggleRight, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { adminService } from "../services/adminService.js";
import { getApiError } from "../services/api.js";
import "./admin-doctors.css";

const blankDoctor = { name: "", email: "", password: "", specialization: "", contactNumber: "", clinicName: "", timeZone: "Asia/Kolkata" };

export default function AdminDoctors() {
  const { logout } = useAuth();
  const [doctors, setDoctors] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(blankDoctor);

  const loadDoctors = useCallback(async () => {
    setLoading(true); setError("");
    try { setDoctors(await adminService.getDoctors()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadDoctors(); }, [loadDoctors]);

  const filteredDoctors = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    if (!search) return doctors;
    return doctors.filter((doctor) => `${doctor.name} ${doctor.specialization} ${doctor.clinicName} ${doctor.contactNumber} ${doctor.userId?.email || ""}`.toLocaleLowerCase().includes(search));
  }, [doctors, query]);

  function openCreate() { setEditing(null); setModalMode("create"); setForm(blankDoctor); setError(""); setNotice(""); }
  function openEdit(doctor) {
    setEditing(doctor);
    setModalMode("edit");
    setForm({ name: doctor.name, email: doctor.userId?.email || "", password: "", specialization: doctor.specialization, contactNumber: doctor.contactNumber, clinicName: doctor.clinicName, timeZone: doctor.timeZone || "Asia/Kolkata" });
    setError(""); setNotice("");
  }
  function closeModal() { setEditing(null); setModalMode(null); setError(""); }
  function changeField(event) { setForm((current) => ({ ...current, [event.target.name]: event.target.value })); }

  async function saveDoctor(event) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      if (modalMode === "edit") {
        await adminService.updateDoctor(editing._id, { specialization: form.specialization, contactNumber: form.contactNumber, clinicName: form.clinicName, timeZone: form.timeZone });
        setNotice(`${editing.name}’s details have been updated.`);
      } else {
        await adminService.createDoctor({ ...form, email: form.email.trim().toLowerCase() });
        setNotice("Doctor account created successfully.");
      }
      closeModal(); await loadDoctors();
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setSaving(false); }
  }

  async function toggleAccount(doctor) {
    const isActive = !doctor.userId?.isActive;
    setBusyId(doctor._id); setError(""); setNotice("");
    try {
      await adminService.setDoctorAccountActive(doctor._id, isActive);
      setDoctors((current) => current.map((item) => item._id === doctor._id ? { ...item, userId: { ...item.userId, isActive } } : item));
      setNotice(`${doctor.name}’s account ${isActive ? "enabled" : "disabled"}.`);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusyId(""); }
  }

  async function toggleAvailability(doctor) {
    const isAvailable = !doctor.isAvailable;
    setBusyId(doctor._id); setError(""); setNotice("");
    try {
      await adminService.updateDoctor(doctor._id, { isAvailable });
      setDoctors((current) => current.map((item) => item._id === doctor._id ? { ...item, isAvailable } : item));
      setNotice(`${doctor.name} is ${isAvailable ? "now available" : "no longer available"} for customer bookings.`);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusyId(""); }
  }

  return <main className="admin-doctors-shell">
    <header className="workspace-nav"><Link className="admin-brand" to="/admin"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>ADMIN</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="admin-doctors-content"><Link className="profile-back" to="/admin"><ArrowLeft size={15} /> Back to overview</Link>
      <section className="admin-doctors-panel"><div className="admin-doctors-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Doctor management</h1><p>Add doctor accounts, update clinic details, and control account and booking availability.</p></div><div className="admin-doctor-heading-actions"><button className="admin-refresh" onClick={loadDoctors} disabled={loading}><RefreshCw size={14} /> Refresh</button><button className="add-doctor-button" onClick={openCreate}><Plus size={15} /> Add doctor</button></div></div>
        {error && !modalMode && <div className="admin-doctors-message admin-doctors-error" role="alert"><span>{error}</span><button onClick={loadDoctors}>Try again</button></div>}{notice && !modalMode && <div className="admin-doctors-message admin-doctors-notice" role="status"><Check size={14} />{notice}</div>}
        <label className="admin-doctor-search"><Search size={15} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, email, specialty, or clinic" aria-label="Search doctors" />{query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</label>
        <div className="admin-doctor-count">{loading ? "Loading doctors…" : `${filteredDoctors.length} of ${doctors.length} doctors`}</div>
        {loading ? <div className="admin-doctors-empty">Loading doctor accounts…</div> : filteredDoctors.length ? <div className="admin-doctor-list">{filteredDoctors.map((doctor) => {
          const accountActive = Boolean(doctor.userId?.isActive);
          const busy = busyId === doctor._id;
          return <article className="admin-doctor-row" key={doctor._id}><span className="admin-doctor-avatar"><Stethoscope size={18} /></span><div className="admin-doctor-main"><strong>Dr. {doctor.name}</strong><span>{doctor.specialization}</span><small>{doctor.userId?.email || "Email unavailable"} · {doctor.clinicName}</small><small>{doctor.contactNumber}</small></div><div className="admin-doctor-badges"><span className={accountActive ? "doctor-badge badge-active" : "doctor-badge badge-inactive"}>{accountActive ? "Account enabled" : "Account disabled"}</span><span className={doctor.isAvailable ? "doctor-badge badge-active" : "doctor-badge badge-inactive"}>{doctor.isAvailable ? "Bookable" : "Not bookable"}</span></div><div className="admin-doctor-actions"><button className="edit-doctor-button" onClick={() => openEdit(doctor)}><Edit3 size={14} /> Edit</button><button className="availability-button" disabled={busy} onClick={() => toggleAvailability(doctor)} title={doctor.isAvailable ? "Disable customer booking availability" : "Enable customer booking availability"}>{doctor.isAvailable ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}{doctor.isAvailable ? "Stop bookings" : "Allow bookings"}</button><button className="account-toggle-button" disabled={busy} onClick={() => toggleAccount(doctor)}>{busy ? "Updating…" : accountActive ? "Disable account" : "Enable account"}</button></div></article>;
        })}</div> : <div className="admin-doctors-empty"><span className="admin-doctor-avatar"><Stethoscope size={18} /></span><h2>{doctors.length ? "No doctors found" : "No doctor accounts yet"}</h2><p>{doctors.length ? "Try a different search." : "Add a doctor to start managing clinic appointments."}</p></div>}
      </section>
    </div>
    {modalMode && <DoctorModal title={modalMode === "edit" ? `Edit Dr. ${editing.name}` : "Add a doctor"} editing={modalMode === "edit"} onClose={closeModal} form={form} changeField={changeField} onSubmit={saveDoctor} saving={saving} error={error} />}
  </main>;
}

function DoctorModal({ title, editing, onClose, form, changeField, onSubmit, saving, error }) {
  return <div className="doctor-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section className="doctor-modal" role="dialog" aria-modal="true" aria-labelledby="doctor-modal-title"><div className="doctor-modal-heading"><div><span className="eyebrow">DOCTOR DETAILS</span><h2 id="doctor-modal-title">{title}</h2></div><button className="doctor-modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button></div>{error && <div className="admin-doctors-message admin-doctors-error" role="alert">{error}</div>}<form className="doctor-modal-form" onSubmit={onSubmit}>
    {!editing && <><label>Doctor name<input name="name" value={form.name} onChange={changeField} required /></label><label>Email address<input type="email" name="email" value={form.email} onChange={changeField} required /></label><label className="modal-full-width">Temporary password<input type="password" name="password" value={form.password} onChange={changeField} minLength={8} required /><small>Share this securely with the doctor. They can sign in with it.</small></label></>}<label>Specialization<input name="specialization" value={form.specialization} onChange={changeField} required /></label><label>Contact number<input type="tel" name="contactNumber" value={form.contactNumber} onChange={changeField} required /></label><label>Clinic name<input name="clinicName" value={form.clinicName} onChange={changeField} required /></label><label>Clinic timezone<input name="timeZone" value={form.timeZone} onChange={changeField} required placeholder="Asia/Kolkata" /><small>Use an IANA timezone such as Asia/Kolkata.</small></label>
    <div className="doctor-modal-footer"><button type="button" className="modal-cancel" onClick={onClose}>Cancel</button><button type="submit" className="add-doctor-button" disabled={saving}><Check size={14} />{saving ? "Saving…" : "Save details"}</button></div>
  </form></section></div>;
}
