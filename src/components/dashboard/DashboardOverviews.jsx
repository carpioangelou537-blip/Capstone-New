import Icon from "../ui/Icon";
import EmptyState from "../ui/EmptyState";
import { getDigitalSkillAlignment, getJobMatchMetrics } from "../../lib/browserMl";

export function AdminDashboardOverview({ alumni, jobs, events, notifications, onNavigate }) {
  const pendingVerifications = alumni.filter((a) => a.verificationStatus === "pending").length;

  const updates = [
    ...notifications.map((n) => ({ id: n.id, text: n.text, date: n.date, icon: "bell", target: "Manage Notifications", link: n.link })),
    ...jobs.map((j) => ({ id: `job-${j.id}`, text: `New posting: ${j.title} at ${j.company}`, date: null, icon: "brief", target: "Career Tools & Job Postings" })),
    ...events.map((e) => ({ id: `ev-${e.id}`, text: `Upcoming: ${e.title}`, date: e.date, icon: "calendar", target: "Manage Event Posting" })),
  ].sort((a, b) => (a.date && b.date ? (a.date < b.date ? 1 : -1) : 0));

  return (
    <div className="panel-block">
      {pendingVerifications > 0 && (
        <div className="lock-banner">
          <Icon name="shield" size={18} />
          <span>{pendingVerifications} alumni {pendingVerifications === 1 ? "registration is" : "registrations are"} waiting for verification.</span>
          <button type="button" className="notif-goto" style={{ marginLeft: "auto" }} onClick={() => onNavigate("Login & Verification")}>
            Review now <Icon name="arrow" size={12} />
          </button>
        </div>
      )}

      <div className="overview-block-title">Latest updates</div>
      <div className="list-block">
        {updates.length === 0 && <EmptyState icon="bell" text="No announcements, postings, or events yet — anything you publish will show up here first." />}
        {updates.slice(0, 5).map((n) => (
          <div className="list-item" key={n.id}>
            <div className="list-item-main">
              <div className="list-item-title" style={{ fontWeight: 500 }}>{n.text}</div>
              <div className="list-item-sub">{n.date || "Just posted"}</div>
              {n.link && /^https?:\/\//i.test(n.link) && (
                <a href={n.link} target="_blank" rel="noopener noreferrer" className="notif-goto" style={{ marginTop: 6, display: "inline-flex" }}>
                  Open link <Icon name="arrow" size={12} />
                </a>
              )}
            </div>
            <button type="button" className="notif-goto" onClick={() => onNavigate(n.target)}>
              Go to {n.target} <Icon name="arrow" size={12} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AlumniDashboardOverview({ me, jobs, events, notifications, onNavigate }) {
  const matchMetrics = getJobMatchMetrics(me, jobs);
  const skillAlignment = getDigitalSkillAlignment(me);
  const matchedJobs = matchMetrics.matchedJobCount;
  const updates = [
    ...notifications.map((n) => ({ id: n.id, text: n.text, date: n.date, target: n.target, link: n.link })),
    ...events.map((e) => ({ id: `ev-${e.id}`, text: `Upcoming: ${e.title}`, date: e.date, target: "Events & Activities" })),
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="panel-block">
      {!me.surveyCompleted && (
        <div className="lock-banner">
          <Icon name="doc" size={18} />
          <span>You haven't completed your alumni survey yet — submit it to update your tracer record and job alignment estimate.</span>
        </div>
      )}

      <div className="overview-block-title">Latest updates</div>
      <div className="list-block" style={{ marginBottom: 22 }}>
        {updates.length === 0 && <EmptyState icon="bell" text="No announcements, postings, or events yet." />}
        {updates.slice(0, 4).map((n) => (
          <div className="list-item" key={n.id}>
            <div className="list-item-main">
              <div className="list-item-title" style={{ fontWeight: 500 }}>{n.text}</div>
              <div className="list-item-sub">{n.date}</div>
              {n.link && /^https?:\/\//i.test(n.link) && (
                <a href={n.link} target="_blank" rel="noopener noreferrer" className="notif-goto" style={{ marginTop: 6, display: "inline-flex" }}>
                  Open link <Icon name="arrow" size={12} />
                </a>
              )}
            </div>
            {n.target && (
              <button type="button" className="notif-goto" onClick={() => onNavigate(n.target)}>
                Go to {n.target} <Icon name="arrow" size={12} />
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="overview-block-title">Career tools</div>
      <div className="overview-grid" style={{ marginBottom: 22 }}>
        <button type="button" className="overview-link" onClick={() => onNavigate("Career Tools")}>
          <span className="overview-link-title"><Icon name="brief" size={15} /> Career Tools</span>
          <span className="overview-link-sub">{jobs.length} open posting{jobs.length === 1 ? "" : "s"}</span>
        </button>
        <button type="button" className="overview-link" onClick={() => onNavigate("Job Alignment")}>
          <span className="overview-link-title"><Icon name="chart" size={15} /> Job Alignment</span>
          <span className="overview-link-sub">{matchedJobs} matched posting{matchedJobs === 1 ? "" : "s"}</span>
        </button>
        <button type="button" className="overview-link" onClick={() => onNavigate("Events & Activities")}>
          <span className="overview-link-title"><Icon name="calendar" size={15} /> Events &amp; Activities</span>
          <span className="overview-link-sub">{events.length} upcoming</span>
        </button>
      </div>

      <div className="overview-block-title">Skill alignment</div>
      <div className="bar-row">
        <div className="bar-label">IT/CS skills</div>
        <div className="bar-track"><div className="bar-fill" style={{ width: `${skillAlignment.score}%` }} /></div>
        <div className="bar-value">{skillAlignment.score}%</div>
      </div>
      <div className="overview-link-sub" style={{ margin: "6px 0 10px" }}>
        {skillAlignment.totalSkills
          ? `${skillAlignment.matchedSkills.length} recognized IT/CS-related skill${skillAlignment.matchedSkills.length === 1 ? "" : "s"} among ${skillAlignment.totalSkills} listed. Direct IT/CS roles use the share of recognized skills; other employed roles add 25 points per recognized skill, up to 100.`
          : "Add skills such as React or SQL to your profile to see your IT/CS skill alignment."}
      </div>
    </div>
  );
}