import { extractJobSkills, mergeLatestSurveyResponses } from "./browserMl.js";
import { isEmployedStatus } from "./utils.js";

export function buildCohortReport({ alumni = [], surveyResponses = [], jobs = [], alignmentLabels = [] }) {
  const verified = mergeLatestSurveyResponses(
    alumni.filter((person) => person.role !== "admin" && person.verificationStatus === "verified"),
    surveyResponses,
  );
  const labelsByUserId = new Map(alignmentLabels.map((item) => [item.userId, item.label]));
  const surveyedUserIds = new Set(surveyResponses.map((response) => response.userId).filter(Boolean));
  const activeJobs = jobs.filter((job) => job.isActive !== false);
  const jobSkillsByKey = new Map();
  extractJobSkills(activeJobs, verified).forEach((job) => job.skills.forEach((value) => {
    const skill = value.trim();
    const key = skill.toLowerCase();
    if (key && !jobSkillsByKey.has(key)) jobSkillsByKey.set(key, skill);
  }));
  const jobSkills = [...jobSkillsByKey.values()];
  const groups = new Map();

  verified.forEach((person) => {
    const program = person.program?.trim() || "Not recorded";
    const gradYear = String(person.gradYear || "Not recorded");
    const key = `${program}\u0000${gradYear}`;
    if (!groups.has(key)) {
      groups.set(key, {
        program,
        gradYear,
        verifiedAlumni: 0,
        surveyResponses: 0,
        employedAlumni: 0,
        knownEmploymentAlumni: 0,
        labeledAlumni: 0,
        alignedAlumni: 0,
        skillGapCounts: new Map(),
      });
    }

    const group = groups.get(key);
    group.verifiedAlumni += 1;
    if (person.userId && surveyedUserIds.has(person.userId)) {
      group.surveyResponses += 1;
    }
    if (isEmployedStatus(person.employed)) {
      group.employedAlumni += 1;
      group.knownEmploymentAlumni += 1;
    } else if (person.employed === "Unemployed") {
      group.knownEmploymentAlumni += 1;
    }
    const label = person.userId ? labelsByUserId.get(person.userId) : null;
    if (label) {
      group.labeledAlumni += 1;
      if (label === "Aligned") group.alignedAlumni += 1;
    }

    const profileSkills = new Set((person.skills || []).map((skill) => String(skill).trim().toLowerCase()));
    jobSkills.forEach((skill) => {
      if (profileSkills.has(skill.toLowerCase())) return;
      group.skillGapCounts.set(skill, (group.skillGapCounts.get(skill) || 0) + 1);
    });
  });

  return [...groups.values()]
    .map((group) => ({
      ...group,
      employmentRate: group.knownEmploymentAlumni
        ? group.employedAlumni / group.knownEmploymentAlumni
        : null,
      alignmentRate: group.labeledAlumni
        ? group.alignedAlumni / group.labeledAlumni
        : null,
      topSkillGaps: [...group.skillGapCounts]
        .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
        .slice(0, 3)
        .map(([skill, alumniMissing]) => ({ skill, alumniMissing })),
    }))
    .sort((left, right) => left.program.localeCompare(right.program)
      || right.gradYear.localeCompare(left.gradYear, undefined, { numeric: true }));
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[\t\r\n ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function buildCohortCsv(cohorts) {
  const rows = [
    [
      "Program",
      "Graduation year",
      "Verified alumni",
      "Alumni with survey responses",
      "Alumni with known employment status",
      "Employed alumni",
      "Employment rate (%)",
      "Manually labeled alumni",
      "Labeled as aligned",
      "Alignment rate of labeled alumni (%)",
      "Top skill gaps vs current job postings",
    ],
    ...cohorts.map((cohort) => [
      cohort.program,
      cohort.gradYear,
      cohort.verifiedAlumni,
      cohort.surveyResponses,
      cohort.knownEmploymentAlumni,
      cohort.employedAlumni,
      cohort.employmentRate === null ? "" : Math.round(cohort.employmentRate * 100),
      cohort.labeledAlumni,
      cohort.alignedAlumni,
      cohort.alignmentRate === null ? "" : Math.round(cohort.alignmentRate * 100),
      cohort.topSkillGaps.map(({ skill, alumniMissing }) => `${skill} (${alumniMissing})`).join("; "),
    ]),
  ];
  return rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
}
