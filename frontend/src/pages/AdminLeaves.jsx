import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, CalendarDays, CalendarOff, Check, HeartPulse, LogOut, RefreshCw, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { adminService } from "../services/adminService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { useAutoRefresh } from "../hooks/useAutoRefresh.js";
import "./admin-leaves.css";

const requestStatuses = ["all", "pending", "approved", "rejected"];

function dateLabel(value) {
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${value}T00:00:00`));
}

export default function AdminLeaves() {
  const { logout } = useAuth();
  const { socket } = useRealtime();
  const [leaves, setLeaves] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [status, setStatus] = useState("pending");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [approvalTarget, setApprovalTarget] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try {
      const [nextLeaves, nextBookings] = await Promise.all([adminService.getLeaveRequests(), adminService.getBookings()]);
      setLeaves(nextLeaves); setBookings(nextBookings); setLastUpdated(new Date());
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);
  useAutoRefresh(() => loadData(false));

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadData(false);
    socket.on("leaveRequested", refresh);
    socket.on("leaveStatusUpdated", refresh);
    return () => {
      socket.off("leaveRequested", refresh);
      socket.off("leaveStatusUpdated", refresh);
    };
  }, [socket, loadData]);

  const filteredLeaves = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return leaves.filter((leave) => {
      const matchesStatus = status === "all" || leave.status === status;
      const searchable = `${leave.doctorId?.name || ""} ${leave.doctorId?.specialization || ""} ${leave.reason || ""} ${leave.startDate || ""} ${leave.endDate || ""}`.toLocaleLowerCase();
      return matchesStatus && (!search || searchable.includes(search));
    });
  }, [leaves, query, status]);

  function countAffected(leave) {
    return bookings.filter((booking) => booking.status === "confirmed" && booking.doctorId?._id === leave.doctorId?._id && booking.appointmentDate >= leave.startDate && booking.appointmentDate <= leave.endDate).length;
  }

  async function review(leave, nextStatus) {
    setBusyId(leave._id); setError(""); setNotice("");
    try {
      const result = await adminService.reviewLeaveRequest(leave._id, nextStatus);
      const cancelledCount = result.cancelledAppointments || 0;
      setNotice(nextStatus === "approved"
        ? `Leave approved. ${cancelledCount} confirmed appointment${cancelledCount === 1 ? " was" : "s were"} cancelled, and affected slots were disabled.`
        : `Leave request for Dr. ${leave.doctorId?.name || "the doctor"} was rejected.`);
      setApprovalTarget(null);
      await loadData();
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setBusyId(""); }
  }

  const affectedCount = approvalTarget ? countAffected(approvalTarget) : 0;

  return <main className="admin-leaves-shell">
    <header className="workspace-nav"><Link className="admin-brand" to="/admin"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>ADMIN</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="admin-leaves-content"><Link className="profile-back" to="/admin"><ArrowLeft size={15} /> Back to overview</Link>
      <section className="admin-leaves-panel"><div className="admin-leaves-heading"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Doctor leave requests</h1><p>Review requested time off. Approving a request also closes affected booking times.</p></div><button className="admin-refresh" onClick={loadData} disabled={loading}><RefreshCw size={14} /> Refresh</button></div>
        {error && <div className="admin-leave-message leave-error" role="alert"><span>{error}</span><button onClick={loadData}>Try again</button></div>}{notice && <div className="admin-leave-message leave-notice" role="status"><Check size={14} />{notice}</div>}
        <div className="leave-list-toolbar"><label className="leave-search"><Search size={15} /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search doctor, specialty, reason…" aria-label="Search leave requests" />{query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={14} /></button>}</label><label className="leave-status-filter">Status<select value={status} onChange={(event) => setStatus(event.target.value)}>{requestStatuses.map((value) => <option key={value} value={value}>{value === "all" ? "All requests" : value[0].toUpperCase() + value.slice(1)}</option>)}</select></label></div>
        <div className="leave-result-count">{loading ? "Loading requests…" : `${filteredLeaves.length} of ${leaves.length} requests · Auto-updates every 15 seconds${lastUpdated ? ` · Updated ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(lastUpdated)}` : ""}`}</div>
        {loading ? <div className="admin-leaves-empty"><span className="spinner" />Loading leave requests…</div> : filteredLeaves.length ? <div className="admin-leave-list">{filteredLeaves.map((leave) => <article className="admin-leave-row" key={leave._id}><span className="admin-leave-icon"><CalendarOff size={17} /></span><div className="admin-leave-main"><strong>Dr. {leave.doctorId?.name || "Doctor"}</strong><span>{leave.doctorId?.specialization || "Specialty unavailable"}{leave.doctorId?.clinicName ? ` · ${leave.doctorId.clinicName}` : ""}</span><small><CalendarDays size={13} /> {dateLabel(leave.startDate)}{leave.endDate !== leave.startDate ? ` – ${dateLabel(leave.endDate)}` : ""}</small><p>{leave.reason}</p><small>Submitted {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(leave.createdAt))}{leave.reviewedBy?.name ? ` · Reviewed by ${leave.reviewedBy.name}` : ""}</small></div><span className={`admin-leave-status leave-status-${leave.status}`}>{leave.status}</span>{leave.status === "pending" && <div className="admin-leave-actions"><button className="approve-leave-button" disabled={busyId === leave._id} onClick={() => setApprovalTarget(leave)}><Check size={14} /> Approve</button><button className="reject-leave-button" disabled={busyId === leave._id} onClick={() => review(leave, "rejected")}>{busyId === leave._id ? "Saving…" : "Reject"}</button></div>}</article>)}</div> : <div className="admin-leaves-empty"><span className="admin-leaves-empty-icon"><CalendarOff size={20} /></span><h2>{leaves.length ? "No matching leave requests" : "No leave requests yet"}</h2><p>{leaves.length ? "Try changing the filters or search." : "Doctor requests for time off will appear here."}</p></div>}
      </section>
    </div>
    {approvalTarget && <div className="leave-approval-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busyId) setApprovalTarget(null); }}><section className="leave-approval-modal" role="dialog" aria-modal="true" aria-labelledby="leave-approval-title"><span className="leave-approval-warning"><AlertTriangle size={20} /></span><h2 id="leave-approval-title">Approve this leave request?</h2><p>Approving Dr. {approvalTarget.doctorId?.name || "the doctor"}’s leave will:</p><ul><li>Disable appointment slots from {dateLabel(approvalTarget.startDate)} through {dateLabel(approvalTarget.endDate)}.</li><li>Cancel {affectedCount} currently confirmed appointment{affectedCount === 1 ? "" : "s"} in that date range.</li><li>Notify affected customers to book another time.</li></ul>{error && <div className="admin-leave-message leave-error" role="alert">{error}</div>}<div className="leave-approval-actions"><button className="leave-modal-cancel" onClick={() => setApprovalTarget(null)} disabled={!!busyId}>Go back</button><button className="leave-modal-approve" onClick={() => review(approvalTarget, "approved")} disabled={!!busyId}>{busyId ? "Approving…" : "Approve leave"}</button></div></section></div>}
  </main>;
}
