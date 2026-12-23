import test from "node:test";
import assert from "node:assert/strict";
import { buildCohortCsv, buildCohortReport } from "./reporting.js";

test("cohort reports use verified alumni and manual labels without inferring alignment", () => {
  const cohorts = buildCohortReport({
    alumni: [
      { userId: "u1", verificationStatus: "verified", program: "BS Computer Science", gradYear: "2024", employed: "Employed", skills: ["JavaScript"] },
      { userId: "u2", verificationStatus: "verified", program: "BS Computer Science", gradYear: "2024", employed: "Unemployed", skills: [] },
      { userId: "u3", verificationStatus: "pending", program: "BS Computer Science", gradYear: "2024", employed: "Employed", skills: [] },
      { userId: "admin", role: "admin", verificationStatus: "verified", program: "BS Computer Science", gradYear: "2024", employed: "Employed", skills: ["SQL"] },
    ],
    surveyResponses: [{ userId: "u2" }],
    jobs: [
      { title: "Developer", skills: ["JavaScript", "SQL"] },
      { title: "Retired role", skills: ["RetiredTool"], isActive: false },
    ],
    alignmentLabels: [
      { userId: "u1", label: "Aligned" },
      { userId: "u2", label: "Not Aligned" },
    ],
  });

  assert.equal(cohorts.length, 1);
  assert.equal(cohorts[0].verifiedAlumni, 2);
  assert.equal(cohorts[0].surveyResponses, 1);
  assert.equal(cohorts[0].knownEmploymentAlumni, 2);
  assert.equal(cohorts[0].employmentRate, 0.5);
  assert.equal(cohorts[0].alignmentRate, 0.5);
  assert.deepEqual(cohorts[0].topSkillGaps, [
    { skill: "SQL", alumniMissing: 2 },
    { skill: "JavaScript", alumniMissing: 1 },
  ]);
});

test("cohort CSV omits personal identifiers and protects spreadsheet formulas", () => {
  const csv = buildCohortCsv([{
    program: "=1+1",
    gradYear: "2024",
    verifiedAlumni: 2,
    surveyResponses: 1,
    employedAlumni: 1,
    employmentRate: 0.5,
    labeledAlumni: 0,
    alignedAlumni: 0,
    alignmentRate: null,
    topSkillGaps: [{ skill: "SQL", alumniMissing: 2 }],
  }]);

  assert.match(csv, /"'=1\+1"/);
  assert.doesNotMatch(csv, /email|name|user.?id/i);
  assert.match(csv, /SQL \(2\)/);
});
