import { ArrowRight, CalendarDays, CalendarPlus, HeartPulse, LogOut, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { Link } from "react-router-dom";
import "./role-home.css";

const roleDetails = {
  customer: { label: "Customer workspace", title: "Your appointments start here.", description: "Find a doctor and book an available appointment in a few steps." , icon: UserRound },
  doctor: { label: "Doctor workspace", title: "Your clinic day, in view.", description: "You’re signed in as a doctor. This workspace is ready for appointment management.", icon: Stethoscope },
  admin: { label: "Admin workspace", title: "Your clinic, at a glance.", description: "You’re signed in as an administrator. This workspace is ready for clinic management.", icon: ShieldCheck },
};

export default function RoleHome() {
  const { user, logout } = useAuth();
  const details = roleDetails[user.role] || roleDetails.customer;
  const Icon = details.icon;

  return (
    <main className="workspace-shell">
      <header className="workspace-nav">
        <div className="brand"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</div>
        <button className="logout-button" onClick={logout}><LogOut size={16} /> Sign out</button>
      </header>
      <section className="workspace-content">
        <span className="eyebrow">{details.label.toUpperCase()}</span>
        <h1>{details.title}</h1>
        <p className="workspace-intro">{details.description}</p>
        <article className="welcome-card">
          <div className="welcome-icon"><Icon size={23} /></div>
          <div><span className="card-label">SIGNED IN AS</span><h2>{user.name}</h2><p>{user.email} <span className="role-chip">{user.role}</span></p></div>
          <ArrowRight className="welcome-arrow" size={20} />
        </article>
        {user.role === "customer" ? <div className="customer-actions"><Link className="customer-cta" to="/customer/book"><span className="cta-icon"><CalendarPlus size={20} /></span><span><strong>Book an appointment</strong><small>Browse doctors and choose an available time</small></span><ArrowRight size={18} /></Link><Link className="customer-cta" to="/customer/appointments"><span className="cta-icon"><CalendarDays size={20} /></span><span><strong>My appointments</strong><small>View bookings, status, and queue token</small></span><ArrowRight size={18} /></Link></div> : <p className="next-step"><span><HeartPulse size={17} /></span> Signed in to your {user.role} workspace.</p>}
      </section>
    </main>
  );
}
