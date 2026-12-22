import { useCallback, useEffect, useState } from "react";
import { Check, Copy, FolderKanban, LoaderCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { api } from "../../services/api";
import { EmptyState, ErrorState, Loading } from "../../components/DataState";

export default function Projects() {
  const [projects, setProjects] = useState(null);
  const [error, setError] = useState(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [createdKey, setCreatedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [detail, setDetail] = useState(null);
  const load = useCallback(async () => { setError(null); try { setProjects(await api.projects()); } catch (err) { setError(err); } }, []);
  useEffect(() => {
    let active = true;
    api.projects().then((result) => { if (active) setProjects(result); }).catch((err) => { if (active) setError(err); });
    return () => { active = false; };
  }, []);
  const create = async (event) => {
    event.preventDefault(); setBusy(true); setError(null); setCreatedKey("");
    try { const result = await api.createProject(form); setCreatedKey(result?.apiKey || ""); setForm({ name: "", description: "" }); await load(); }
    catch (err) { setError(err); } finally { setBusy(false); }
  };
  const revoke = async (project) => {
    if (!window.confirm(`Revoke the API key for “${project.name}”? This cannot be undone.`)) return;
    try { await api.revokeProject(project.id); setDetail(null); await load(); }
    catch (err) { setError(err); }
  };
  const copyKey = async () => { try { await navigator.clipboard.writeText(createdKey); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setError(new Error("Clipboard access is unavailable in this browser.")); } };
  const openDetail = async (project) => { try { setDetail(await api.project(project.id)); } catch (err) { setError(err); } };
  return <div className="page-stack">
    <section className="welcome-row"><div><div className="eyebrow">TENANT WORKSPACE</div><h2>Projects</h2><p>Manage your organization’s projects and their telemetry credentials.</p></div><button className="button button-secondary" onClick={load}><RefreshCw size={15} /> Refresh</button></section>
    <section className="panel"><div className="panel-heading"><div><h3>Project access</h3><p>Incident and telemetry APIs use the project bound to your current secure login cookie.</p></div></div><div className="inline-error">Secure project switching is not available in this backend. Signing in selects the first active project; this page cannot change the authenticated project.</div></section>
    <section className="panel"><div className="panel-heading"><div><h3>Create project</h3><p>A new ingestion API key is returned once. Copy it now; it will not be retained after leaving this page.</p></div><Plus size={17} /></div><form className="project-form" onSubmit={create}><label>Project name<input value={form.name} onChange={(e) => setForm((v) => ({ ...v, name: e.target.value }))} required /></label><label>Description <span className="muted">(optional)</span><input value={form.description} onChange={(e) => setForm((v) => ({ ...v, description: e.target.value }))} /></label><button className="button button-primary" disabled={busy}>{busy ? <LoaderCircle className="spin" size={16} /> : <Plus size={16} />} Create project</button></form>
      {createdKey && <div className="created-key" role="status"><strong>Project API key — copy it now</strong><code>{createdKey}</code><button className="copy-button" onClick={copyKey}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy API key"}</button><small>This key is held only in page memory and disappears when you navigate away or reload.</small></div>}
      {error && <ErrorState error={error} onRetry={load} />}
    </section>
    <section className="panel"><div className="panel-heading"><div><h3>Available projects</h3><p>Project membership and status are determined by the backend.</p></div></div>{error && !projects ? <ErrorState error={error} onRetry={load} /> : projects === null ? <Loading label="Loading projects" /> : projects.length ? <div className="project-list">{projects.map((project) => <article className="project-row" key={project.id}><span className="project-icon"><FolderKanban size={18} /></span><div className="project-info"><strong>{project.name}</strong><p>{project.description || "No description"}</p></div><span className={`analysis-badge status-${String(project.status || "unknown").toLowerCase()}`}>{project.status || "Unknown"}</span><button className="text-button" onClick={() => openDetail(project)}>Details</button><button className="icon-button" aria-label={`Revoke ${project.name}`} title="Revoke project key" onClick={() => revoke(project)}><Trash2 size={16} /></button></article>)}</div> : <EmptyState title="No active projects" detail="Create a project to receive a one-time API key." />}</section>
    {detail && <section className="panel"><div className="panel-heading"><div><h3>{detail.name}</h3><p>Project details returned by the backend</p></div><button className="text-button" onClick={() => setDetail(null)}>Close</button></div><dl className="detail-list"><dt>Status</dt><dd>{detail.status}</dd><dt>Description</dt><dd>{detail.description || "—"}</dd><dt>Project ID</dt><dd className="mono">{detail.id}</dd></dl></section>}
  </div>;
}
