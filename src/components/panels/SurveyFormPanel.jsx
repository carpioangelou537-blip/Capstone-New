import { useState } from "react";
import Icon from "../ui/Icon";
import { EMPLOYMENT_OPTIONS, SKILL_OPTIONS } from "../../lib/constants";

function uniqueSkills(skills) {
  const seen = new Set();
  return (skills || []).reduce((unique, skill) => {
    const value = String(skill).trim();
    const normalized = value.toLowerCase();
    if (value && !seen.has(normalized)) {
      seen.add(normalized);
      unique.push(value);
    }
    return unique;
  }, []);
}

export default function SurveyFormPanel({
  me,
  email = "",
  onSubmit,
  onSavePersonalDetails,
  showPersonalDetails = false,
  surveyHistory = [],
  submitLabel = "Submit survey",
}) {
  const [visibleHistoryCount, setVisibleHistoryCount] = useState(3);
  const [employed, setEmployed] = useState(EMPLOYMENT_OPTIONS.includes(me.employed) ? me.employed : "Unemployed");
  const [jobTitle, setJobTitle] = useState(me.jobTitle || "");
  const [companyName, setCompanyName] = useState(me.companyName || "");
  const [businessName, setBusinessName] = useState(me.businessName || "");
  const [years, setYears] = useState(me.years || "");
  const initialSkills = uniqueSkills(me.skills || []);
  const [selectedSkills, setSelectedSkills] = useState(
    () => initialSkills.filter((skill) => SKILL_OPTIONS.some((option) => option.toLowerCase() === skill.toLowerCase())),
  );
  const [otherSkills, setOtherSkills] = useState(
    () => initialSkills.filter((skill) => !SKILL_OPTIONS.some((option) => option.toLowerCase() === skill.toLowerCase())).join(", "),
  );
  const [done, setDone] = useState(me.surveyCompleted);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState(me.dateOfBirth || "");
  const [contactNumber, setContactNumber] = useState(me.contactNumber || "");
  const [address, setAddress] = useState(me.address || "");
  const age = dateOfBirth ? (() => {
    const [year, month, day] = dateOfBirth.split("-").map(Number);
    const today = new Date();
    return today.getFullYear() - year - (
      today.getMonth() + 1 < month
      || (today.getMonth() + 1 === month && today.getDate() < day) ? 1 : 0
    );
  })() : null;

  async function submit(e) {
    e.preventDefault();
    const skills = uniqueSkills([...selectedSkills, ...otherSkills.split(",")]);
    setSaving(true);
    setError("");
    try {
      if (showPersonalDetails && onSavePersonalDetails) {
        const profileSaved = await onSavePersonalDetails({
          dateOfBirth,
          contactNumber: contactNumber.trim(),
          address: address.trim(),
        });
        if (!profileSaved) return;
      }
      const saved = await onSubmit({
        employed,
        jobTitle: employed === "Employed" ? jobTitle.trim() : "",
        companyName: employed === "Employed" ? companyName.trim() : "",
        businessName: employed === "Self Employed" ? businessName.trim() : "",
        years: employed === "Employed" || employed === "Self Employed" ? years.trim() : "",
        skills,
      });
      if (saved) setDone(true);
      else setError("The survey was not saved. Review the error notification and try again.");
    } catch (submitError) {
      setError(submitError.message || "Could not submit the survey.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel-block">
      <form className="panel-form" onSubmit={submit}>
        {showPersonalDetails && (
          <>
            <div className="overview-block-title">Personal details</div>
            <div className="row">
              <label>Date of Birth
                <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} autoComplete="bday" />
              </label>
              <label>Contact Number
                <input type="tel" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} autoComplete="tel" />
              </label>
            </div>
            <label>Login email address
              <input type="email" value={email} readOnly />
            </label>
            <div className="list-item-sub" style={{ marginTop: -8, marginBottom: 8 }}>
              Age: {age === null ? "Not provided" : age}
            </div>
            <label>Address
              <input value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
            </label>
          </>
        )}
        <label>Current employment status
          <select value={employed} onChange={(e) => setEmployed(e.target.value)}>
            {EMPLOYMENT_OPTIONS.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </label>

        {employed === "Employed" && (
          <>
            <label>Current job title
              <input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Junior Web Developer" required />
            </label>
            <div className="row">
              <label>Company name
                <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Iligan Digital Solutions" required />
              </label>
              <label>Years employed
                <input value={years} onChange={(e) => setYears(e.target.value)} type="number" min="0" step="0.5" placeholder="e.g. 2" required />
              </label>
            </div>
          </>
        )}

        {employed === "Self Employed" && (
          <div className="row">
            <label>Business name
              <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="e.g. Reyes Web Studio" required />
            </label>
            <label>Years in business
              <input value={years} onChange={(e) => setYears(e.target.value)} type="number" min="0" step="0.5" placeholder="e.g. 3" required />
            </label>
          </div>
        )}

        <fieldset className="survey-skills-fieldset">
          <legend style={{ padding: "0 6px" }}>Skills gained since graduating</legend>
          <div className="survey-skill-grid">
            {SKILL_OPTIONS.map((skill) => {
              const isSelected = selectedSkills.some((selected) => selected.toLowerCase() === skill.toLowerCase());
              return (
                <label key={skill} className={`survey-skill-option${isSelected ? " is-selected" : ""}`}>
                  <input
                    className="survey-skill-checkbox"
                    type="checkbox"
                    checked={isSelected}
                    onChange={(event) => setSelectedSkills((current) => event.target.checked
                      ? uniqueSkills([...current, skill])
                      : current.filter((selected) => selected.toLowerCase() !== skill.toLowerCase()))}
                  />
                  <span>{skill}</span>
                </label>
              );
            })}
          </div>
          <label className="survey-other-skills">Other skills <span>(comma separated)</span>
            <input value={otherSkills} onChange={(e) => setOtherSkills(e.target.value)} placeholder="Type any other skills" />
          </label>
        </fieldset>
        <button type="submit" className="btn-primary btn-block" style={{ maxWidth: 240 }} disabled={saving}>
          {saving ? "Saving…" : done ? "Update survey" : submitLabel}
        </button>
        {error && <p role="alert" style={{ color: "var(--color-error)", margin: 0 }}>{error}</p>}
        {done && <span className="confirm-badge"><Icon name="check" size={13} /> Survey on file — available for review by the AAO</span>}
      </form>

      <div className="overview-block-title" style={{ marginTop: 24 }}>My survey history</div>
      {surveyHistory.length === 0 ? (
        <p style={{ fontSize: "0.82rem", color: "#6b6b6b", marginTop: 4 }}>
          Your previous survey submissions will appear here.
        </p>
      ) : (
        <div className="list-block" style={{ marginTop: 8 }}>
          {surveyHistory.slice(0, visibleHistoryCount).map((response, index) => (
            <div className="list-item" key={response.id}>
              <div className="list-item-main">
                <div className="list-item-title">
                  {index === 0 ? "Latest response" : `Previous response ${index}`}
                </div>
                <div className="list-item-sub">
                  {response.submittedAt ? new Date(response.submittedAt).toLocaleDateString() : "Date unavailable"} · {response.employed}
                  {response.jobTitle ? ` · ${response.jobTitle}` : ""}
                  {response.companyName ? ` at ${response.companyName}` : ""}
                  {response.businessName ? ` · ${response.businessName}` : ""}
                </div>
              </div>
              <div className="chip-row">
                {uniqueSkills(response.skills).map((skill) => <span className="chip" key={`${response.id}-${skill.toLowerCase()}`}>{skill}</span>)}
              </div>
            </div>
          ))}
          {surveyHistory.length > 3 && (
            <div className="survey-history-actions">
              {visibleHistoryCount < surveyHistory.length ? (
                <>
                  <button type="button" className="survey-history-action" onClick={() => setVisibleHistoryCount((count) => Math.min(count + 3, surveyHistory.length))}>Show more</button>
                  <button type="button" className="survey-history-action" onClick={() => setVisibleHistoryCount(surveyHistory.length)}>Show all</button>
                </>
              ) : (
                <button type="button" className="survey-history-action" onClick={() => setVisibleHistoryCount(3)}>Show less</button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}