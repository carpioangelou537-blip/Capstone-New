import { useState } from "react";
import Icon from "../ui/Icon";
import { ProgramSelect, YearSelect } from "../ui/Selects";
import { StatusPill, VerifyPill } from "../ui/Pills";

export default function ManageUsersPanel({ alumni, onAdd, onUpdate, onRemove }) {
  const [name, setName] = useState("");
  const [program, setProgram] = useState("BS Computer Science");
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [editingId, setEditingId] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(8);
  const filteredAlumni = alumni.filter((alumnus) =>
    String(alumnus.name || "").toLocaleLowerCase().startsWith(searchQuery.trim().toLocaleLowerCase())
  );

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      if (await onAdd({ name: name.trim(), program, gradYear: year })) setName("");
    } finally {
      setSaving(false);
    }
  }

  function beginEdit(alumnus) {
    setEditingId(alumnus.id);
    setEditValues({
      name: alumnus.name || "",
      program: alumnus.program || "BS Computer Science",
      gradYear: alumnus.gradYear || "",
      employed: alumnus.employed || "Unknown",
      jobTitle: alumnus.jobTitle || "",
      skills: (alumnus.skills || []).join(", "),
    });
  }

  async function saveEdit(event) {
    event.preventDefault();
    if (!editingId || !onUpdate) return;
    setSaving(true);
    try {
      const saved = await onUpdate(editingId, {
        ...editValues,
        name: editValues.name.trim(),
        skills: editValues.skills.split(",").map((skill) => skill.trim()).filter(Boolean),
      });
      if (saved) setEditingId(null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel-block">
      <form className="panel-form" onSubmit={submit}>
        <div className="row">
          <label>
            Full name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Juan Dela Cruz" />
          </label>
          <ProgramSelect value={program} onChange={setProgram} />
          <YearSelect value={year} onChange={setYear} />
        </div>
        <button type="submit" className="btn-ghost" style={{ alignSelf: "flex-start" }} disabled={saving}>
          <Icon name="plus" size={14} /> Add alumnus
        </button>
      </form>

      <form className="panel-search" onSubmit={(event) => { event.preventDefault(); setSearchQuery(searchInput); }}>
        <input
          type="search"
          aria-label="Search user accounts by name"
          placeholder="Search users by name"
          value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setSearchQuery(event.target.value);
            }}
        />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Program</th><th>Year</th><th>Survey</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            {filteredAlumni.length ? filteredAlumni.slice(0, visibleCount).map((a) => (
              <tr key={a.id}>
                <td data-label="Name">{a.name}{a.isSelf ? " (You)" : ""}</td>
                <td data-label="Program">{a.program}</td>
                <td data-label="Year">{a.gradYear}</td>
                <td data-label="Survey"><StatusPill status={a.surveyCompleted} /></td>
                <td data-label="Status"><VerifyPill status={a.verificationStatus} /></td>
                <td data-label="Actions">
                  {!a.isSelf && (
                    <div className="list-item-actions">
                      <button type="button" className="btn-ghost" onClick={() => beginEdit(a)} aria-label={`Edit ${a.name}`}>Edit</button>
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => {
                          if (window.confirm(`Permanently remove ${a.name}'s alumni record?`)) onRemove(a.id);
                        }}
                        aria-label={`Remove ${a.name}`}
                      >
                        <Icon name="trash" size={15} />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )) : <tr><td colSpan={6} className="empty-state">No user names start with “{searchQuery}”.</td></tr>}
          </tbody>
        </table>
      </div>
      {editingId && (
        <form className="panel-form" onSubmit={saveEdit} style={{ marginTop: 16 }}>
          <div className="overview-block-title">Edit alumni record</div>
          <div className="row">
            <label>Full name
              <input value={editValues.name} onChange={(event) => setEditValues((values) => ({ ...values, name: event.target.value }))} required />
            </label>
            <label>Program
              <select value={editValues.program} onChange={(event) => setEditValues((values) => ({ ...values, program: event.target.value }))}>
                <option>BS Computer Science</option>
                <option>BS Information Technology</option>
              </select>
            </label>
            <label>Graduation year
              <input type="number" min="1990" max={new Date().getFullYear()} value={editValues.gradYear} onChange={(event) => setEditValues((values) => ({ ...values, gradYear: event.target.value }))} required />
            </label>
          </div>
          <div className="row">
            <label>Employment status
              <select value={editValues.employed} onChange={(event) => setEditValues((values) => ({ ...values, employed: event.target.value }))}>
                <option>Unknown</option>
                <option>Employed</option>
                <option>Self Employed</option>
                <option>Unemployed</option>
              </select>
            </label>
            <label>Current job title
              <input value={editValues.jobTitle} onChange={(event) => setEditValues((values) => ({ ...values, jobTitle: event.target.value }))} />
            </label>
          </div>
          <label>Skills (comma separated)
            <input value={editValues.skills} onChange={(event) => setEditValues((values) => ({ ...values, skills: event.target.value }))} />
          </label>
          <div className="list-item-actions">
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button>
            <button type="button" className="btn-ghost" onClick={() => setEditingId(null)} disabled={saving}>Cancel</button>
          </div>
        </form>
      )}
      {filteredAlumni.length > visibleCount && (
        <button type="button" className="btn-ghost" style={{ marginTop: 12 }} onClick={() => setVisibleCount((count) => count + 8)}>
          View more users ({filteredAlumni.length - visibleCount} remaining)
        </button>
      )}
    </div>
  );
}