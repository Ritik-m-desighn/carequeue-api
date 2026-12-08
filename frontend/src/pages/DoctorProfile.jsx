import { useEffect, useState } from "react";
import { ArrowLeft, Check, HeartPulse, LogOut, Save, Stethoscope } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { doctorService } from "../services/doctorService.js";
import { getApiError } from "../services/api.js";
import "./doctor-profile.css";

const emptyProfile = { name: "", specialization: "", contactNumber: "", clinicName: "", timeZone: "Asia/Kolkata" };

export default function DoctorProfile() {
  const { updateUser, logout } = useAuth();
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    doctorService.getProfile()
      .then((doctor) => setProfile({
        name: doctor.name || "",
        specialization: doctor.specialization || "",
        contactNumber: doctor.contactNumber || "",
        clinicName: doctor.clinicName || "",
        timeZone: doctor.timeZone || "Asia/Kolkata",
      }))
      .catch((requestError) => setError(getApiError(requestError)))
      .finally(() => setLoading(false));
  }, []);

  function changeField(event) {
    setProfile((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSuccess("");
  }

  async function saveProfile(event) {
    event.preventDefault(); setSaving(true); setError(""); setSuccess("");
    try {
      const updated = await doctorService.updateProfile(profile);
      setProfile({
        name: updated.name || "",
        specialization: updated.specialization || "",
        contactNumber: updated.contactNumber || "",
        clinicName: updated.clinicName || "",
        timeZone: updated.timeZone || "Asia/Kolkata",
      });
      updateUser({ name: updated.name });
      setSuccess("Your profile has been updated.");
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setSaving(false); }
  }

  return <main className="doctor-profile-shell">
    <header className="workspace-nav"><Link className="doctor-brand" to="/doctor"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>DOCTOR</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="doctor-profile-content">
      <Link className="profile-back" to="/doctor"><ArrowLeft size={15} /> Back to dashboard</Link>
      <section className="doctor-profile-card"><div className="profile-heading"><span className="profile-icon"><Stethoscope size={20} /></span><div><span className="eyebrow">DOCTOR WORKSPACE</span><h1>Profile details</h1><p>Keep your clinic and contact information up to date.</p></div></div>
        {error && <div className="profile-message profile-error" role="alert">{error}</div>}
        {success && <div className="profile-message profile-success" role="status"><Check size={15} />{success}</div>}
        {loading ? <div className="profile-loading">Loading profile…</div> : <form onSubmit={saveProfile} className="doctor-profile-form">
          <label>Doctor name<input name="name" value={profile.name} onChange={changeField} required maxLength={100} /></label>
          <label>Specialization<input name="specialization" value={profile.specialization} onChange={changeField} required maxLength={100} /></label>
          <label>Contact number<input name="contactNumber" type="tel" value={profile.contactNumber} onChange={changeField} required maxLength={30} /></label>
          <label>Clinic name<input name="clinicName" value={profile.clinicName} onChange={changeField} required maxLength={120} /></label>
          <label>Clinic timezone<input name="timeZone" value={profile.timeZone} onChange={changeField} required placeholder="Asia/Kolkata" /><small>Use an IANA timezone such as Asia/Kolkata or America/New_York.</small></label>
          <div className="profile-form-footer"><span>Changes are saved to your doctor profile.</span><button type="submit" disabled={saving}><Save size={15} />{saving ? "Saving…" : "Save changes"}</button></div>
        </form>}
      </section>
    </div>
  </main>;
}
