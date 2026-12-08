import { useState } from "react";
import { ArrowLeft, ArrowRight, HeartPulse, KeyRound, ShieldCheck } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { authService } from "../services/authService.js";
import { getApiError } from "../services/api.js";
import "./password-recovery.css";

export default function PasswordRecovery({ mode }) {
  const isReset = mode === "reset";
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token") || "";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(isReset && !token ? "This reset link is missing its token. Request a new one." : "");
  const [message, setMessage] = useState("");

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      if (isReset) {
        if (!token) throw new Error("This reset link is missing its token. Request a new one.");
        if (password !== confirmPassword) throw new Error("The passwords do not match.");
        const result = await authService.resetPassword(token, password);
        setMessage(result.message);
      } else {
        const result = await authService.requestPasswordReset(email);
        setMessage(result.message);
      }
    } catch (requestError) { setError(requestError.response ? getApiError(requestError) : requestError.message); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell">
    <section className="auth-story">
      <div className="brand"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</div>
      <div className="story-copy"><span className="eyebrow">ACCOUNT SECURITY</span><h1>Get back to<br /><em>your care.</em></h1><p>Reset your password securely and return to your CareQueue workspace.</p><div className="story-points"><div><KeyRound size={18} /><span>One-time reset link</span></div><div><ShieldCheck size={18} /><span>Reset links expire after 15 minutes</span></div></div></div>
      <div className="story-footer">SMART APPOINTMENT &amp; QUEUE MANAGEMENT</div>
    </section>
    <section className="auth-panel"><div className="mobile-brand brand"><span className="brand-mark"><HeartPulse size={21} /></span> CareQueue</div>
      <div className="auth-card recovery-card"><div className="auth-heading"><span className="eyebrow">ACCOUNT RECOVERY</span><h2>{isReset ? "Choose a new password" : "Forgot your password?"}</h2><p>{isReset ? "Set a new password for your account." : "Enter your account email and we’ll send reset instructions."}</p></div>
        {message ? <div className="recovery-success" role="status"><ShieldCheck size={20} /><div><strong>{isReset ? "Password updated" : "Check your reset instructions"}</strong><p>{message}</p>{!isReset && <small>In local development, the backend prints the reset link in its running terminal.</small>}</div></div> : <form className="auth-form" onSubmit={submit}>
          {isReset ? <><label>New password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="new-password" minLength={8} placeholder="At least 8 characters" required /></label><label>Confirm new password<input type="password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" minLength={8} placeholder="Enter it again" required /></label></> : <label>Email address<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" placeholder="you@example.com" required /></label>}
          {error && <div className="form-error" role="alert">{error}</div>}
          {isReset && <p className="form-hint">Use at least 8 characters. The reset link works once and expires in 15 minutes.</p>}
          <button className="primary-button" type="submit" disabled={busy || (isReset && !token)}>{busy ? "Please wait…" : isReset ? "Reset password" : "Send reset instructions"}{!busy && <ArrowRight size={17} />}</button>
        </form>}
        {isReset && !token && <Link className="recovery-back-link" to="/forgot-password">Request a new reset link</Link>}
        <Link className="recovery-back-link" to="/login"><ArrowLeft size={14} /> Back to sign in</Link>
      </div>
      <div className="auth-copyright">© 2026 CareQueue <span>•</span> Appointment management made clearer</div>
    </section>
  </main>;
}
