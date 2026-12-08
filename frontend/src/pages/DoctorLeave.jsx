import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, CalendarOff, Check, HeartPulse, LogOut, Send } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { doctorService } from "../services/doctorService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import "./doctor-leave.css";

function todayValue() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export default function DoctorLeave() {
  const { logout } = useAuth();
  const { socket } = useRealtime();
  const [form, setForm] = useState({ startDate: "", endDate: "", reason: "" });
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRequests = useCallback(async () => {
    setError("");
    try { setRequests(await doctorService.getLeaveRequests()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadRequests();
    socket.on("leaveStatusUpdated", refresh);
    return () => socket.off("leaveStatusUpdated", refresh);
  }, [socket, loadRequests]);

  function updateField(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSuccess("");
  }

  async function submitRequest(event) {
    event.preventDefault(); setError(""); setSuccess("");
    if (form.endDate < form.startDate) {
      setError("The end date must be the same as or after the start date.");
      return;
    }
    if (!form.reason.trim()) {
      setError("Please enter a reason for your leave request.");
      return;
    }
    setSubmitting(true);
    try {
      await doctorService.requestLeave({ ...form, reason: form.reason.trim() });
      setForm({ startDate: "", endDate: "", reason: "" });
      setSuccess("Your leave request was sent to the admin for review.");
      await loadRequests();
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setSubmitting(false); }
  }

  return <main className="doctor-leave-shell">
    <header className="workspace-nav"><Link className="doctor-brand" to="/doctor"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>DOCTOR</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="doctor-leave-content"><Link className="profile-back" to="/doctor"><ArrowLeft size={15} /> Back to dashboard</Link>
      <section className="leave-request-card"><div className="leave-heading"><span className="leave-icon"><CalendarOff size={20} /></span><div><span className="eyebrow">DOCTOR WORKSPACE</span><h1>Request time off</h1><p>Send your requested dates to the admin. Your request will show as pending until reviewed.</p></div></div>
        {error && <div className="leave-message leave-error" role="alert">{error}</div>}{success && <div className="leave-message leave-success" role="status"><Check size={15} />{success}</div>}
        <form className="leave-form" onSubmit={submitRequest}>
          <label>First day off<input type="date" name="startDate" value={form.startDate} min={todayValue()} onChange={updateField} required /></label>
          <label>Last day off<input type="date" name="endDate" value={form.endDate} min={form.startDate || todayValue()} onChange={updateField} required /></label>
          <label className="leave-reason">Reason<textarea name="reason" value={form.reason} onChange={updateField} placeholder="Briefly explain your request" rows={3} maxLength={500} required /></label>
          <div className="leave-submit-row"><span>The admin will review and update the request status.</span><button type="submit" disabled={submitting}><Send size={14} />{submitting ? "Sending…" : "Submit request"}</button></div>
        </form>
      </section>
      <section className="leave-history-card"><div className="leave-history-heading"><div><span className="eyebrow">YOUR REQUESTS</span><h2>Leave request history</h2></div><button onClick={loadRequests} disabled={loading}><CalendarDays size={14} /> Refresh</button></div>
        {loading ? <div className="leave-empty">Loading requests…</div> : requests.length ? <div className="leave-list">{requests.map((request) => <article className="leave-item" key={request._id}><div className="leave-date-icon"><CalendarDays size={16} /></div><div className="leave-item-main"><strong>{dateLabel(request.startDate)}{request.endDate !== request.startDate ? ` – ${dateLabel(request.endDate)}` : ""}</strong><p>{request.reason}</p><small>Submitted {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(request.createdAt))}{request.reviewedBy?.name ? ` · Reviewed by ${request.reviewedBy.name}` : ""}</small></div><span className={`leave-status leave-status-${request.status}`}>{request.status}</span></article>)}</div> : <div className="leave-empty">No leave requests yet.</div>}
      </section>
    </div>
  </main>;
}
