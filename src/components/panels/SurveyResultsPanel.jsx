import { useState } from "react";
import { isEmployedStatus } from "../../lib/utils";
import { latestSurveyResponses, mergeLatestSurveyResponses } from "../../lib/browserMl";
import Icon from "../ui/Icon";
import EmptyState from "../ui/EmptyState";

export default function SurveyResultsPanel({ alumni, surveyResponses }) {
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(8);
  const [selectedProgram, setSelectedProgram] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const [selectedEmployment, setSelectedEmployment] = useState("all");
  const [expandedId, setExpandedId] = useState(null);
  const verifiedAlumni = alumni.filter((person) => (
    person.role !== "admin" && person.verificationStatus === "verified"
  ));
  const total = verifiedAlumni.length;
  const responses = surveyResponses || [];
  const latestByUser = latestSurveyResponses(responses);
  const latestResponses = [...latestByUser.values()];
  const currentAlumni = mergeLatestSurveyResponses(verifiedAlumni, responses);
  const completed = verifiedAlumni.filter((a) => a.surveyCompleted || latestByUser.has(a.userId)).length;
  const knownEmployment = currentAlumni.filter((person) => (
    isEmployedStatus(person.employed) || person.employed === "Unemployed"
  )).length;
  const employed = currentAlumni.filter((person) => isEmployedStatus(person.employed)).length;
  const pct = total ? Math.round((completed / total) * 100) : 0;
  const empPct = knownEmployment ? Math.round((employed / knownEmployment) * 100) : 0;
  const nameByUser = new Map(alumni.filter((a) => a.userId).map((a) => [a.userId, a.name]));
  const alumniByUser = new Map(alumni.filter((person) => person.userId).map((person) => [person.userId, person]));
  const programs = [...new Set(verifiedAlumni.map((person) => person.program).filter(Boolean))].sort();
  const years = [...new Set(verifiedAlumni.map((person) => String(person.gradYear || "")).filter(Boolean))]
    .sort((left, right) => right.localeCompare(left, undefined, { numeric: true }));
  const filteredResponses = latestResponses.filter((response) => {
    const person = alumniByUser.get(response.userId);
    const nameMatches = String(nameByUser.get(response.userId) || "Alumni survey")
      .toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase());
    const programMatches = selectedProgram === "all" || person?.program === selectedProgram;
    const yearMatches = selectedYear === "all" || String(person?.gradYear || "") === selectedYear;
    const employmentMatches = selectedEmployment === "all" || response.employed === selectedEmployment;
    return nameMatches && programMatches && yearMatches && employmentMatches;
  });

  return (
    <div className="panel-block">
      <div className="access-check-row">
        <div className="access-check-item">
          <Icon name="chart" size={16} />
          <span>Each submitted survey is stored in the survey responses table and drives these stats.</span>
        </div>
        <div className="access-check-stat">
          <b>{latestResponses.length}</b>
          <span>alumni with responses</span>
        </div>
      </div>
      <div className="bar-row" style={{ marginTop: 4 }}>
        <div className="bar-label">Survey completion</div>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
        <div className="bar-value">{pct}%</div>
      </div>
      <div className="bar-row">
        <div className="bar-label">Employment rate</div>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${empPct}%` }} /></div>
        <div className="bar-value">{empPct}%</div>
      </div>
      <p className="list-item-sub" style={{ margin: "0 0 12px" }}>
        Among {knownEmployment} verified alumni with known outcomes; unknown status is excluded.
      </p>
      <form
        className="panel-search"
        onSubmit={(event) => {
          event.preventDefault();
          setSearchQuery(searchInput);
        }}
      >
        <input
          type="search"
          aria-label="Search survey results by alumni name"
          placeholder="Search survey results by name"
          value={searchInput}
          onChange={(event) => {
            setSearchInput(event.target.value);
            setSearchQuery(event.target.value);
          }}
        />
        <button type="submit" className="btn-primary">Search</button>
      </form>
      <div className="report-filters" style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
        <label>Program
          <select value={selectedProgram} onChange={(event) => setSelectedProgram(event.target.value)}>
            <option value="all">All programs</option>
            {programs.map((program) => <option key={program}>{program}</option>)}
          </select>
        </label>
        <label>Graduation year
          <select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)}>
            <option value="all">All years</option>
            {years.map((year) => <option key={year}>{year}</option>)}
          </select>
        </label>
        <label>Employment
          <select value={selectedEmployment} onChange={(event) => setSelectedEmployment(event.target.value)}>
            <option value="all">All statuses</option>
            <option>Employed</option>
            <option>Self Employed</option>
            <option>Unemployed</option>
            <option>Unknown</option>
          </select>
        </label>
      </div>
      <div className="list-block" style={{ marginTop: 18 }}>
        {latestResponses.length === 0 && <EmptyState icon="chart" text="No survey responses yet. They'll appear here as alumni submit theirs." />}
        {latestResponses.length > 0 && filteredResponses.length === 0 && (
          <EmptyState icon="chart" text={`No survey results match “${searchQuery}”.`} />
        )}
        {filteredResponses.slice(0, visibleCount).map((response) => (
          <button
            type="button"
            className="list-item survey-result-item"
            key={response.id}
            onClick={() => setExpandedId(expandedId === response.id ? null : response.id)}
            aria-expanded={expandedId === response.id}
          >
            <div className="list-item-main">
              <div className="list-item-title">{nameByUser.get(response.userId) || "Alumni survey"}</div>
              <div className="list-item-sub">
                {alumniByUser.get(response.userId)?.program || "Program not recorded"}
                {" · Class of "}{alumniByUser.get(response.userId)?.gradYear || "—"}
                {" · "}{response.submittedAt ? new Date(response.submittedAt).toLocaleDateString() : "Date unavailable"}
                {" · "}{response.employed}
              </div>
            </div>
            <div className="chip-row">{response.skills.slice(0, 3).map((s) => <span className="chip" key={s}>{s}</span>)}</div>
            {expandedId === response.id && (
              <div className="survey-result-details">
                <div><b>Current role:</b> {response.jobTitle || "Not recorded"}</div>
                <div><b>Company:</b> {response.companyName || "Not recorded"}</div>
                <div><b>Years in role:</b> {response.years || "Not recorded"}</div>
                <div><b>All reported skills:</b> {response.skills.length ? response.skills.join(", ") : "None recorded"}</div>
                <div className="list-item-sub">Only authorized administrators can view individual responses.</div>
              </div>
            )}
          </button>
        ))}
        {filteredResponses.length > visibleCount && (
          <button type="button" className="btn-ghost" onClick={() => setVisibleCount((count) => count + 8)}>
            View more survey results ({filteredResponses.length - visibleCount} remaining)
          </button>
        )}
      </div>
    </div>
  );
}