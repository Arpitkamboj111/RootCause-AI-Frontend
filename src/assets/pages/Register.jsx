import { useState } from "react";
import { Activity, ArrowRight, LoaderCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../../services/api";

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ organizationName: "", username: "", email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await api.register({ username: form.username, email: form.email, password: form.password });
      navigate("/login", { replace: true, state: { notice: "Account created. The current backend assigns the organization name from your username, so the entered organization name was not saved. Sign in to continue." } });
    } catch (err) { setError(errorMessage(err)); } finally { setBusy(false); }
  };
  return <main className="login-screen"><section className="login-card"><div className="brand login-brand"><span className="brand-icon"><Activity size={22} /></span><span><b>RootCause<span className="accent"> AI</span></b><small>Production incident investigator</small></span></div><div className="login-copy"><div className="eyebrow">CREATE WORKSPACE</div><h1>Register your account</h1><p>Create a secure tenant workspace to start investigating incidents.</p></div><p className="inline-error">The current backend does not accept an organization name during registration. It creates “&lt;username&gt; Workspace” instead.</p><form onSubmit={submit} className="login-form"><label>Organization name<input autoComplete="organization" value={form.organizationName} onChange={change("organizationName")} required /></label><label>Username<input autoComplete="username" value={form.username} onChange={change("username")} minLength={3} maxLength={100} required /></label><label>Email<input type="email" autoComplete="email" value={form.email} onChange={change("email")} required /></label><label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={change("password")} minLength={8} required /></label>{error && <div className="form-error" role="alert">{error}</div>}<button className="button button-primary login-submit" disabled={busy}>{busy ? <LoaderCircle className="spin" size={17} /> : <>Create account <ArrowRight size={16} /></>}</button></form><p className="login-footnote">Already registered? <Link to="/login">Sign in</Link></p></section></main>;
}
