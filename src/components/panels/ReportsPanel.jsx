import { useMemo, useState } from "react";
import { buildCohortCsv, buildCohortReport } from "../../lib/reporting";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import EmptyState from "../ui/EmptyState";

function percentage(value) {
  return value === null ? "Not enough labeled data" : `${Math.round(value * 100)}%`;
}

export default function ReportsPanel({ alumni, jobs, surveyResponses, alignmentLabels }) {
  const [selectedProgram, setSelectedProgram] = useState("all");
  const [selectedYear, setSelectedYear] = useState("all");
  const cohorts = useMemo(
    () => buildCohortReport({ alumni, jobs, surveyResponses, alignmentLabels }),
    [alumni, jobs, surveyResponses, alignmentLabels],
  );
  const programs = [...new Set(cohorts.map((cohort) => cohort.program))].sort();
  const years = [...new Set(cohorts.map((cohort) => cohort.gradYear))]
    .sort((left, right) => right.localeCompare(left, undefined, { numeric: true }));
  const filtered = cohorts.filter((cohort) => (
    (selectedProgram === "all" || cohort.program === selectedProgram)
    && (selectedYear === "all" || cohort.gradYear === selectedYear)
  ));
  const chartData = filtered.map((cohort) => ({
    cohort: `${cohort.program} · ${cohort.gradYear}`,
    employmentPercent: cohort.employmentRate === null ? null : Math.round(cohort.employmentRate * 100),
    alignmentPercent: cohort.alignmentRate === null ? null : Math.round(cohort.alignmentRate * 100),
  }));

  function downloadCsv() {
    const blob = new Blob([buildCohortCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "alumni-cohort-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="panel-block">
      <div className="report-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
        <button type="button" className="btn-primary" onClick={downloadCsv} disabled={filtered.length === 0}>
          Download aggregate CSV
        </button>
        <button type="button" className="btn-ghost" onClick={() => window.print()} disabled={filtered.length === 0}>
          Print / Save as PDF
        </button>
      </div>

      <p className="list-item-sub" style={{ lineHeight: 1.55, marginBottom: 14 }}>
        This report includes verified alumni only and exports cohort-level aggregates, not names,
        emails, contact details, or account IDs. Employment rate uses the latest available survey/profile status and excludes unknown outcomes.
        Alignment rate uses only Alumni Affairs Office labels; unlabeled alumni are not assumed to be
        aligned. Skill gaps count verified profiles missing skills in active job postings. Small
        program/year cohorts may still be identifiable, so share reports only with authorized reviewers.
      </p>

      <div className="report-filters" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <label>
          Program
          <select value={selectedProgram} onChange={(event) => setSelectedProgram(event.target.value)}>
            <option value="all">All programs</option>
            {programs.map((program) => <option value={program} key={program}>{program}</option>)}
          </select>
        </label>
        <label>
          Graduation year
          <select value={selectedYear} onChange={(event) => setSelectedYear(event.target.value)}>
            <option value="all">All years</option>
            {years.map((year) => <option value={year} key={year}>{year}</option>)}
          </select>
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon="chart" text="No verified alumni records are available for this report yet." />
      ) : (
        <>
          <div className="overview-block-title">Employment and labeled alignment by cohort</div>
          <div style={{ width: "100%", height: 300, marginBottom: 18 }}>
            <ResponsiveContainer>
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 52 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6e1df" vertical={false} />
                <XAxis dataKey="cohort" interval={0} angle={-24} textAnchor="end" height={64} tick={{ fontSize: 10 }} />
                <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                <Tooltip formatter={(value) => (value == null ? "No labeled data" : `${value}%`)} />
                <Legend />
                <Bar dataKey="employmentPercent" name="Employment rate" fill="#5c0f1a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="alignmentPercent" name="Aligned among labeled alumni" fill="#8b1e3f" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="table-wrap">
            <table className="data-table">
            <thead>
              <tr>
                <th>Program</th>
                <th>Year</th>
                <th>Verified</th>
                <th>Survey respondents</th>
                <th>Known status</th>
                <th>Employment rate</th>
                <th>Alignment rate</th>
                <th>Top skill gaps vs postings</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((cohort) => (
                <tr key={`${cohort.program}-${cohort.gradYear}`}>
                  <td data-label="Program">{cohort.program}</td>
                  <td data-label="Year">{cohort.gradYear}</td>
                  <td data-label="Verified">{cohort.verifiedAlumni}</td>
                  <td data-label="Survey respondents">{cohort.surveyResponses}</td>
                  <td data-label="Known status">{cohort.knownEmploymentAlumni}</td>
                  <td data-label="Employment rate">
                    {percentage(cohort.employmentRate)}
                    <span className="list-item-sub"> ({cohort.employedAlumni}/{cohort.knownEmploymentAlumni})</span>
                  </td>
                  <td data-label="Alignment rate">
                    {percentage(cohort.alignmentRate)}
                    <span className="list-item-sub"> ({cohort.alignedAlumni}/{cohort.labeledAlumni} labeled)</span>
                  </td>
                  <td data-label="Top skill gaps">
                    {cohort.topSkillGaps.length
                      ? cohort.topSkillGaps.map(({ skill, alumniMissing }) => `${skill} (${alumniMissing})`).join(", ")
                      : "No active job requirements recorded"}
                  </td>
                </tr>
              ))}
            </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
