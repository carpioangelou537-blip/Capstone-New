import { useEffect, useState } from "react";
import { ALIGNMENT_LABEL_OPTIONS, PROGRAM_OPTIONS } from "../../lib/constants";
import Icon from "../ui/Icon";

function splitSkills(value) {
  const seen = new Set();
  return value.split(",").map((skill) => skill.trim()).filter((skill) => {
    const key = skill.toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export default function CurriculumDataPanel({
  alumni,
  courses,
  alignmentLabels,
  onAddCourse,
  onUpdateCourse,
  onRemoveCourse,
  onSaveAlignmentLabel,
}) {
  const [title, setTitle] = useState("");
  const [program, setProgram] = useState(PROGRAM_OPTIONS[0]);
  const [syllabus, setSyllabus] = useState("");
  const [competencies, setCompetencies] = useState("");
  const [selectedLabels, setSelectedLabels] = useState({});
  const [visibleAlumniCount, setVisibleAlumniCount] = useState(8);
  const [visibleCourseCount, setVisibleCourseCount] = useState(8);
  const [savingUserIds, setSavingUserIds] = useState(() => new Set());
  const [error, setError] = useState("");
  const [editingCourseId, setEditingCourseId] = useState(null);
  const [savingCourse, setSavingCourse] = useState(false);

  useEffect(() => {
    setSelectedLabels(Object.fromEntries(alignmentLabels.map((item) => [item.userId, item.label])));
  }, [alignmentLabels]);

  const labelableAlumni = alumni
    .filter((person) => person.verificationStatus === "verified" && person.userId && person.jobTitle?.trim())
    .sort((left, right) => left.name.localeCompare(right.name));

  async function submitCourse(event) {
    event.preventDefault();
    setError("");
    setSavingCourse(true);
    try {
      const course = {
        title: title.trim(),
        program,
        description: syllabus.trim(),
        competencies: splitSkills(competencies),
      };
      if (editingCourseId) await onUpdateCourse(editingCourseId, course);
      else await onAddCourse(course);
      setTitle("");
      setSyllabus("");
      setCompetencies("");
      setEditingCourseId(null);
    } catch (saveError) {
      setError(saveError.message || "Could not save curriculum data.");
    } finally {
      setSavingCourse(false);
    }
  }

  function editCourse(course) {
    setEditingCourseId(course.id);
    setTitle(course.title || "");
    setProgram(course.program || PROGRAM_OPTIONS[0]);
    setSyllabus(course.description || "");
    setCompetencies((course.competencies || []).join(", "));
    setError("");
  }

  function cancelCourseEdit() {
    setEditingCourseId(null);
    setTitle("");
    setSyllabus("");
    setCompetencies("");
  }

  async function saveLabel(userId) {
    const label = selectedLabels[userId];
    if (!label) return;
    setError("");
    setSavingUserIds((current) => new Set(current).add(userId));
    try {
      await onSaveAlignmentLabel(userId, label);
    } catch (saveError) {
      setError(saveError.message || "Could not save the manual alignment label.");
    } finally {
      setSavingUserIds((current) => {
        const next = new Set(current);
        next.delete(userId);
        return next;
      });
    }
  }

  async function removeCourse(id) {
    const course = courses.find((item) => item.id === id);
    if (!window.confirm(`Permanently remove ${course?.title || "this curriculum course"}?`)) return;
    setError("");
    try {
      await onRemoveCourse(id);
    } catch (removeError) {
      setError(removeError.message || "Could not remove the curriculum course.");
    }
  }

  return (
    <section style={{ marginTop: 22 }}>
      <div className="overview-block-title">Manage curriculum and manual alignment labels</div>
      <p className="list-item-sub" style={{ margin: "0 0 14px", lineHeight: 1.5 }}>
        Add IT/CS course competencies and syllabus topics for TF-IDF job-course scores. Label verified alumni with their real employment-to-program alignment; CART trains only from these saved human labels.
      </p>

      <form className="panel-form" onSubmit={submitCourse}>
        <div className="row">
          <label>Course name
            <input value={title} onChange={(event) => setTitle(event.target.value)} required placeholder="e.g. Web Development" />
          </label>
          <label>Program
            <select value={program} onChange={(event) => setProgram(event.target.value)}>
              {PROGRAM_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
        </div>
        <label>Syllabus topics / description
          <textarea value={syllabus} onChange={(event) => setSyllabus(event.target.value)} rows={3} placeholder="Paste relevant syllabus topics or course outcomes." />
        </label>
        <label>Curriculum skills (comma separated)
          <input value={competencies} onChange={(event) => setCompetencies(event.target.value)} placeholder="JavaScript, SQL, Networking" />
        </label>
        <div className="list-item-actions">
          <button type="submit" className="btn-ghost" style={{ alignSelf: "flex-start" }} disabled={savingCourse}>
            <Icon name={editingCourseId ? "check" : "plus"} size={14} /> {savingCourse ? "Saving…" : editingCourseId ? "Save course changes" : "Add curriculum course"}
          </button>
          {editingCourseId && (
            <button type="button" className="btn-ghost" disabled={savingCourse} onClick={cancelCourseEdit}>Cancel edit</button>
          )}
        </div>
      </form>

      {courses.length > 0 && (
        <div className="list-block" style={{ marginTop: 14 }}>
          {courses.slice(0, visibleCourseCount).map((course) => (
            <div className="list-item" key={course.id}>
              <div className="list-item-main">
                <div className="list-item-title">{course.title}</div>
                <div className="list-item-sub">{course.program}</div>
                {course.description && <div className="list-item-sub">{course.description}</div>}
                {course.competencies.length > 0 && (
                  <div className="chip-row" style={{ marginTop: 6 }}>
                    {course.competencies.map((skill) => <span className="chip" key={`${course.id}-${skill}`}>{skill}</span>)}
                  </div>
                )}
              </div>
              <div className="list-item-actions">
                <button type="button" className="btn-ghost" onClick={() => editCourse(course)} aria-label={`Edit ${course.title}`}>Edit</button>
                <button type="button" className="btn-danger" onClick={() => removeCourse(course.id)} aria-label={`Remove ${course.title}`}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </div>
          ))}
          {courses.length > visibleCourseCount && (
            <button type="button" className="btn-ghost" onClick={() => setVisibleCourseCount((count) => count + 8)}>
              View more curriculum courses
            </button>
          )}
        </div>
      )}

      <div className="overview-block-title" style={{ marginTop: 22 }}>Manually labeled CART training data</div>
      <p className="list-item-sub" style={{ margin: "0 0 10px", lineHeight: 1.5 }}>
        Label alumni with a current job title. At least four labeled records and two examples per represented class are needed to report cross-validated CART metrics.
      </p>
      {labelableAlumni.length === 0 ? (
        <div className="list-item-sub">Verified alumni with job titles will appear here for labeling.</div>
      ) : (
        <div className="list-block">
          {labelableAlumni.slice(0, visibleAlumniCount).map((person) => (
            <div className="list-item" key={person.userId}>
              <div className="list-item-main">
                <div className="list-item-title">{person.name}</div>
                <div className="list-item-sub">{person.jobTitle} · {person.program} · {person.employed}</div>
              </div>
              <div className="list-item-actions">
                <select
                  aria-label={`Alignment label for ${person.name}`}
                  value={selectedLabels[person.userId] || ""}
                  onChange={(event) => setSelectedLabels((current) => ({ ...current, [person.userId]: event.target.value }))}
                >
                  <option value="">Choose label</option>
                  {ALIGNMENT_LABEL_OPTIONS.map((option) => <option key={option} value={option}>{option}</option>)}
                </select>
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={!selectedLabels[person.userId] || savingUserIds.has(person.userId)}
                  onClick={() => saveLabel(person.userId)}
                >
                  {savingUserIds.has(person.userId) ? "Saving…" : "Save label"}
                </button>
              </div>
            </div>
          ))}
          {labelableAlumni.length > visibleAlumniCount && (
            <button type="button" className="btn-ghost" onClick={() => setVisibleAlumniCount((count) => count + 8)}>
              View more alumni to label ({labelableAlumni.length - visibleAlumniCount} remaining)
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" style={{ color: "var(--color-error)", marginTop: 10, fontSize: "0.82rem" }}>{error}</p>}
    </section>
  );
}
