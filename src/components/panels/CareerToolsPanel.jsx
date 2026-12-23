import { useState } from "react";
import EmptyState from "../ui/EmptyState";
import Icon from "../ui/Icon";
import MLInsights from "./MLInsights";
import { isHttpLink } from "../../lib/utils";

export default function CareerToolsPanel({
  jobs,
  alumni = [],
  courses = [],
  surveyResponses = [],
  currentAlumnus,
  employabilityPrediction,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleJobsCount, setVisibleJobsCount] = useState(10);
  const activeJobs = jobs.filter((job) => job.isActive !== false);
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase();
  const filteredJobs = activeJobs.filter((job) =>
    [job.title, job.company, job.description, ...(job.skills || [])]
      .some((value) => String(value || "").toLocaleLowerCase().includes(normalizedQuery))
  );
  const visibleJobs = filteredJobs.slice(0, visibleJobsCount);

  return (
    <div className="panel-block">
      <MLInsights
        alumni={alumni}
        jobs={activeJobs}
        courses={courses}
        surveyResponses={surveyResponses}
        currentAlumnus={currentAlumnus}
        employabilityPrediction={employabilityPrediction}
      />
      {activeJobs.length === 0 && <EmptyState icon="brief" text="No postings yet — check back once the AAO publishes openings." />}
      {activeJobs.length > 0 && (
        <section>
          <div className="overview-block-title">Browse all job listings</div>
          <p className="list-item-sub" style={{ margin: "0 0 10px", lineHeight: 1.5 }}>
            Listings link to LinkedIn or Facebook searches and may change over time. Confirm each role’s details with the original poster.
          </p>
          <form className="panel-search" role="search" onSubmit={(event) => event.preventDefault()}>
            <input
              type="search"
              aria-label="Search job listings by title, source, or skill"
              placeholder="Search jobs by title, source, or skill"
              value={searchQuery}
              onChange={(event) => {
                setSearchQuery(event.target.value);
                setVisibleJobsCount(10);
              }}
            />
          </form>
          <div className="list-item-sub" style={{ marginBottom: 8 }}>
            Showing {visibleJobs.length} of {filteredJobs.length} matching listings
          </div>
          <div className="list-block">
            {visibleJobs.map((job) => (
              <div className="list-item" key={job.id}>
                <div className="list-item-main">
                  <div className="list-item-title">{job.title}</div>
                  <div className="list-item-sub">{job.company} · {job.employmentType || "Not specified"}</div>
                  {job.skills.length > 0 && (
                    <div className="chip-row" style={{ marginTop: 6 }}>
                      {job.skills.map((skill) => <span className="chip" key={skill}>{skill}</span>)}
                    </div>
                  )}
                  {job.link && isHttpLink(job.link) && (
                    <a href={job.link} target="_blank" rel="noopener noreferrer" className="notif-goto" style={{ marginTop: 8, display: "inline-flex" }}>
                      <Icon name="arrow" size={12} /> {job.company === "LinkedIn" || job.company === "Facebook" ? `Browse on ${job.company}` : "View posting"}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
          {visibleJobs.length < filteredJobs.length && (
            <button
              type="button"
              className="btn-ghost"
              style={{ marginTop: 10 }}
              onClick={() => setVisibleJobsCount((count) => count + 10)}
            >
              Show more
            </button>
          )}
          {filteredJobs.length === 0 && <EmptyState icon="brief" text="No job listings match your search. Try another title, source, or skill." />}
        </section>
      )}
    </div>
  );
}