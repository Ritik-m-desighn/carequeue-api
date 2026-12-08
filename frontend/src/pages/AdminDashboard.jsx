import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowRight, CalendarCheck, CalendarDays, CheckCircle2, HeartPulse, LogOut, RefreshCw, ShieldCheck, Stethoscope, UserRound, UserX, UsersRound, Clock3, ClipboardList, CalendarOff } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { adminService } from "../services/adminService.js";
import { getApiError } from "../services/api.js";
import { useRealtime } from "../context/RealtimeContext.jsx";
import { useAutoRefresh } from "../hooks/useAutoRefresh.js";
import "./admin-dashboard.css";

const statCards = [
  { key: "totalCustomers", label: "CUSTOMERS", icon: UserRound },
  { key: "totalDoctors", label: "DOCTORS", icon: Stethoscope },
  { key: "totalBookings", label: "ALL BOOKINGS", icon: CalendarDays },
  { key: "todayBookings", label: "TODAY’S BOOKINGS", icon: CalendarCheck },
  { key: "confirmedBookings", label: "CONFIRMED", icon: CheckCircle2 },
  { key: "cancelledBookings", label: "CANCELLED", icon: UserX },
];

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const { socket } = useRealtime();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);

  const loadDashboard = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    setError("");
    try { setDashboard(await adminService.getDashboard()); setLastUpdated(new Date()); }
    catch (requestError) { setError(getApiError(requestError)); }
    finally { if (showLoading) setLoading(false); }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);
  useAutoRefresh(() => loadDashboard(false));

  useEffect(() => {
    if (!socket) return undefined;
    const refresh = () => loadDashboard(false);
    ["bookingCreated", "bookingCancelled", "bookingUpdated", "bookingStatusUpdated", "leaveRequested", "leaveStatusUpdated"].forEach((event) => socket.on(event, refresh));
    return () => ["bookingCreated", "bookingCancelled", "bookingUpdated", "bookingStatusUpdated", "leaveRequested", "leaveStatusUpdated"].forEach((event) => socket.off(event, refresh));
  }, [socket, loadDashboard]);

  return <main className="admin-dashboard-shell">
    <header className="workspace-nav"><Link className="admin-brand" to="/admin"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue <small>ADMIN</small></Link><button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button></header>
    <div className="admin-dashboard-content">
      <section className="admin-welcome"><div><span className="eyebrow">ADMIN WORKSPACE</span><h1>Clinic overview</h1><p>Welcome, {user?.name || "Administrator"}. Here’s the latest snapshot of your clinic.</p></div><div className="admin-header-actions"><Link className="admin-manage-link" to="/admin/doctors"><UsersRound size={14} /> Manage doctors</Link><Link className="admin-manage-link" to="/admin/slots"><Clock3 size={14} /> View slots</Link><Link className="admin-manage-link" to="/admin/bookings"><ClipboardList size={14} /> Bookings</Link><Link className="admin-manage-link" to="/admin/leaves"><CalendarOff size={14} /> Leave requests</Link><button className="admin-refresh" onClick={loadDashboard} disabled={loading}><RefreshCw size={15} /> Refresh</button></div></section>
      {error && <div className="admin-error" role="alert"><span>{error}</span><button onClick={loadDashboard}>Try again</button></div>}
      <section className="admin-stat-grid" aria-label="Clinic statistics">{statCards.map(({ key, label, icon: Icon }) => <article className="admin-stat-card" key={key}><span className="admin-stat-icon"><Icon size={18} /></span><div><small>{label}</small><strong>{loading ? "—" : dashboard?.[key] ?? 0}</strong></div></article>)}</section>
      <section className="admin-attention-card"><span className="admin-attention-icon"><Activity size={19} /></span><div><span className="eyebrow">NEEDS REVIEW</span><h2>{loading ? "—" : dashboard?.pendingLeaves ?? 0} pending leave requests</h2><p>Doctor leave requests awaiting an admin decision.</p></div><Link className="admin-review-requests" to="/admin/leaves">Review requests <ArrowRight size={14} /></Link><ShieldCheck className="admin-attention-mark" size={21} /></section>
      <p className="admin-refresh-note">Auto-updates every 15 seconds{lastUpdated ? ` · Updated ${new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" }).format(lastUpdated)}` : ""}.</p>
    </div>
  </main>;
}
