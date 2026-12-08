import { useState } from "react";
import { ArrowRight, CalendarDays, HeartPulse, ShieldCheck, Stethoscope } from "lucide-react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getApiError } from "../services/api.js";
import { roleHome } from "../components/ProtectedRoute.jsx";

export default function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={roleHome(user.role)} replace />;

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const signedIn = isRegister
        ? await register(form.name, form.email, form.password)
        : await login(form.email, form.password);
      navigate(roleHome(signedIn.role), { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <section className="auth-story">
        <div className="brand"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</div>
        <div className="story-copy">
          <span className="eyebrow">SMART APPOINTMENTS, BETTER CARE</span>
          <h1>Your care journey,<br /><em>all in one place.</em></h1>
          <p>Book with confidence and keep every appointment moving smoothly.</p>
          <div className="story-points">
            <div><CalendarDays size={18} /><span>Simple appointment booking</span></div>
            <div><Stethoscope size={18} /><span>One connected care team</span></div>
            <div><ShieldCheck size={18} /><span>Your account, protected by role</span></div>
          </div>
        </div>
        <div className="story-footer">SMART APPOINTMENT &amp; QUEUE MANAGEMENT</div>
      </section>

      <section className="auth-panel">
        <div className="mobile-brand brand"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</div>
        <div className="auth-card">
          <div className="auth-heading">
            <span className="eyebrow">WELCOME TO CAREQUEUE</span>
            <h2>{isRegister ? "Create your account" : "Welcome back"}</h2>
            <p>{isRegister ? "Get started by creating a customer account." : "Sign in to continue to your workspace."}</p>
          </div>

          <div className="auth-switch" aria-label="Authentication options">
            <Link className={!isRegister ? "selected" : ""} to="/login">Sign in</Link>
            <Link className={isRegister ? "selected" : ""} to="/register">Create account</Link>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {isRegister && <label>Full name<input name="name" value={form.name} onChange={update} placeholder="e.g. Sam Taylor" autoComplete="name" required minLength={2} /></label>}
            <label>Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required /></label>
            <label>Password<input name="password" type="password" value={form.password} onChange={update} placeholder="Enter your password" autoComplete={isRegister ? "new-password" : "current-password"} required minLength={isRegister ? 6 : undefined} /></label>
            {!isRegister && <Link className="forgot-password-link" to="/forgot-password">Forgot your password?</Link>}
            {error && <div className="form-error" role="alert">{error}</div>}
            {isRegister && <p className="form-hint">Customer registration only. Doctor and admin accounts are created by an administrator.</p>}
            <button className="primary-button" type="submit" disabled={busy}>
              {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
          <p className="auth-footnote">By continuing, you agree to use CareQueue responsibly and keep your sign-in details private.</p>
        </div>
        <div className="auth-copyright">© 2026 CareQueue <span>•</span> Appointment management made clearer</div>
      </section>
    </main>
  );
}
