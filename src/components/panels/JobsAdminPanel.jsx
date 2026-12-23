import { useState } from "react";
import Icon from "../ui/Icon";
import { isHttpLink } from "../../lib/utils";

function splitSkills(value) {
  return [...new Set(value.split(",").map((skill) => skill.trim()).filter(Boolean))];
}

function blankJob() {
  return {
    title: "",
    company: "",
    employmentType: "Not specified",
    description: "",
    skills: "",
    link: "",
  };
}

export default function JobsAdminPanel({ jobs, onAdd, onUpdate, onToggleActive }) {
  const [visibleJobsCount, setVisibleJobsCount] = useState(10);
  const [form, setForm] = useState(blankJob);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function setField(name, value) {
    setForm((current) => ({ ...current, [name]: value }));
  }

  function edit(job) {
    setEditingId(job.id);
    setForm({
      title: job.title || "",
      company: job.company || "",
      employmentType: job.employmentType || "Not specified",
      description: job.description || "",
      skills: (job.skills || []).join(", "),
      link: job.link || "",
    });
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const record = {
      ...form,
      title: form.title.trim(),
      company: form.company.trim(),
      description: form.description.trim(),
      skills: splitSkills(form.skills),
      link: form.link.trim(),
      isActive: editingId
        ? jobs.find((job) => job.id === editingId)?.isActive !== false
        : true,
    };
    try {
      const saved = editingId
        ? await onUpdate(editingId, record)
        : await onAdd(record);
      if (!saved) {
        setError("The job posting was not saved. Review the error notification and try again.");
        return;
      }
      setForm(blankJob());
      setEditingId(null);
    } catch (saveError) {
      setError(saveError.message || "Could not save this job posting.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(job) {
    setError("");
    setSaving(true);
    try {
      const saved = await onToggleActive(job.id);
      if (!saved) setError("The posting status was not changed. Review the error notification and try again.");
    } catch (toggleError) {
      setError(toggleError.message || "Could not change the posting status.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel-block">
      <form className="panel-form" onSubmit={submit}>
        <div className="overview-block-title">{editingId ? "Edit job posting" : "Create job posting"}</div>
        <div className="row">
          <label>Job title
            <input value={form.title} onChange={(event) => setField("title", event.target.value)} required placeholder="Frontend Developer" />
          </label>
          <label>Company
            <input value={form.company} onChange={(event) => setField("company", event.target.value)} required placeholder="Company name" />
          </label>
          <label>Employment type
            <select value={form.employmentType} onChange={(event) => setField("employmentType", event.target.value)}>
              <option>Not specified</option>
              <option>Full-time</option>
              <option>Part-time</option>
              <option>Contract</option>
              <option>Internship</option>
              <option>Temporary</option>
            </select>
          </label>
        </div>
        <label>Skills needed (comma separated)
          <input value={form.skills} onChange={(event) => setField("skills", event.target.value)} placeholder="React, JavaScript" />
        </label>
        <label>Job description
          <textarea value={form.description} onChange={(event) => setField("description", event.target.value)} rows={3} placeholder="Describe the role, responsibilities, and required competencies." />
        </label>
        <label>Posting link
          <input value={form.link} onChange={(event) => setField("link", event.target.value)} type="url" placeholder="https://company.example/jobs/123" />
        </label>
        <div className="list-item-actions">
          <button type="submit" className="btn-ghost" disabled={saving}>
            <Icon name={editingId ? "check" : "plus"} size={14} /> {saving ? "Saving…" : editingId ? "Save changes" : "Publish posting"}
          </button>
          {editingId && (
            <button type="button" className="btn-ghost" disabled={saving} onClick={() => { setEditingId(null); setForm(blankJob()); }}>
              Cancel edit
            </button>
          )}
        </div>
      </form>
      {error && <p role="alert" style={{ color: "var(--color-error)", marginTop: 10, fontSize: "0.82rem" }}>{error}</p>}

      <div className="overview-block-title" style={{ marginTop: 22 }}>All job postings</div>
      {jobs.length > 0 && (
        <div className="list-item-sub" style={{ marginBottom: 8 }}>
          Showing {Math.min(visibleJobsCount, jobs.length)} of {jobs.length} postings
        </div>
      )}
      <div className="list-block">
        {jobs.slice(0, visibleJobsCount).map((job) => (
          <div className="list-item" key={job.id}>
            <div className="list-item-main">
              <div className="list-item-title">
                {job.title} {!job.isActive && <span className="pill muted">Inactive</span>}
              </div>
              <div className="list-item-sub">{job.company} · {job.employmentType || "Not specified"}</div>
              {job.description && <div className="list-item-sub">{job.description}</div>}
              <div className="chip-row" style={{ marginTop: 6 }}>
                {(job.skills || []).map((skill) => <span className="chip" key={`${job.id}-${skill}`}>{skill}</span>)}
              </div>
              {job.link && isHttpLink(job.link) && (
                <a href={job.link} target="_blank" rel="noopener noreferrer" className="notif-goto" style={{ marginTop: 8, display: "inline-flex" }}>
                  <Icon name="arrow" size={12} /> View posting
                </a>
              )}
            </div>
            <div className="list-item-actions">
              <button type="button" className="btn-ghost" disabled={saving} onClick={() => edit(job)}>Edit</button>
              <button type="button" className="btn-ghost" disabled={saving} onClick={() => toggleActive(job)}>
                {job.isActive === false ? "Activate" : "Deactivate"}
              </button>
            </div>
          </div>
        ))}
        {jobs.length === 0 && <div className="list-item-sub">No job postings have been added.</div>}
      </div>
      {visibleJobsCount < jobs.length && (
        <button type="button" className="btn-ghost" style={{ marginTop: 10 }} onClick={() => setVisibleJobsCount((count) => count + 10)}>
          Show more
        </button>
      )}
    </div>
  );
}
