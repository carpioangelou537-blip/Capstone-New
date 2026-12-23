import { useEffect, useState } from "react";
import { ADMIN_FEATURES, getAlumniFeatures } from "../../lib/constants";
import Icon from "../ui/Icon";
import AnimatedNumber from "../ui/AnimatedNumber";
import DashboardSidebar from "./DashboardSidebar";
import DashboardHeader from "./DashboardHeader";
import { AdminDashboardOverview, AlumniDashboardOverview } from "./DashboardOverviews";
import LoginAndVerificationPanel from "../panels/LoginAndVerificationPanel";
import ManageUsersPanel from "../panels/ManageUsersPanel";
import AlumniInfoPanel from "../panels/AlumniInfoPanel";
import SurveyResultsPanel from "../panels/SurveyResultsPanel";
import NotifyComposerPanel from "../panels/NotifyComposerPanel";
import JobsAdminPanel from "../panels/JobsAdminPanel";
import EventsAdminPanel from "../panels/EventsAdminPanel";
import SurveyFormPanel from "../panels/SurveyFormPanel";
import JobAlignmentPanel from "../panels/JobAlignmentPanel";
import CareerToolsPanel from "../panels/CareerToolsPanel";
import EventsAlumniPanel from "../panels/EventsAlumniPanel";
import AnalyticsPanel from "../panels/AnalyticsPanel";
import ReportsPanel from "../panels/ReportsPanel";
import CurriculumDataPanel from "../panels/CurriculumDataPanel";
import AdminActivityLogsPanel from "../panels/AdminActivityLogsPanel";
import ProfileModal from "../modals/ProfileModal";
import SurveyModal from "../modals/SurveyModal";

export default function Dashboard({ role, name, me, email, domain, onLogout }) {
  const {
    alumni,
    jobs,
    events,
    notifications,
    surveyResponses,
    skillsHistory,
    verificationDocuments,
    adminActivityLogs,
    analyticsRuns,
    curriculumCourses,
    alignmentLabels,
    employabilityPredictions,
    actions,
  } = domain;
  const safeMe = me || {
    id: null,
    userId: null,
    name: name || (role === "admin" ? "Administrator" : "Alumnus"),
    program: "",
    gradYear: "",
    dateOfBirth: "",
    address: "",
    contactNumber: "",
    employed: "Unknown",
    jobTitle: "",
    companyName: "",
    businessName: "",
    years: "",
    skills: [],
    surveyCompleted: false,
    avatar: null,
    verificationStatus: role === "admin" ? "verified" : "pending",
    isSelf: false,
  };
  const features = role === "admin" ? ADMIN_FEATURES : getAlumniFeatures();
  const notificationReadKey = `alumni-tracer-read-${role}-${safeMe.userId || safeMe.id || "guest"}`;
  const seenFeaturesKey = `alumni-tracer-seen-${role}-${safeMe.userId || safeMe.id || "guest"}`;

  const [active, setActive] = useState(features[0].title);
  const [entered, setEntered] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [surveyModalOpen, setSurveyModalOpen] = useState(false);
  const [surveyDismissed, setSurveyDismissed] = useState(false);
  const [readNotificationIds, setReadNotificationIds] = useState([]);
  const [seenFeatures, setSeenFeatures] = useState([]);
  const [navigationHistory, setNavigationHistory] = useState([]);

  useEffect(() => {
    if (!mobileMenuOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileMenuOpen]);

  useEffect(() => {
    try {
      setReadNotificationIds(JSON.parse(localStorage.getItem(notificationReadKey) || "[]"));
    } catch {
      setReadNotificationIds([]);
    }
  }, [notificationReadKey]);

  useEffect(() => {
    try {
      setSeenFeatures(JSON.parse(localStorage.getItem(seenFeaturesKey) || "[]"));
    } catch {
      setSeenFeatures([]);
    }
  }, [seenFeaturesKey]);

  const unreadNotificationCount = notifications.filter((notification) => !readNotificationIds.includes(String(notification.id))).length;

  function markNotificationsRead() {
    const ids = notifications.map((notification) => String(notification.id));
    const nextReadIds = [...new Set([...readNotificationIds, ...ids])];
    setReadNotificationIds(nextReadIds);
    localStorage.setItem(notificationReadKey, JSON.stringify(nextReadIds));
  }

  function toggleNotifications() {
    const opening = !notifOpen;
    setNotifOpen(opening);
    if (opening) markNotificationsRead();
  }

  function markFeatureSeen(title) {
    const nextSeen = [...new Set([...seenFeatures, title])];
    setSeenFeatures(nextSeen);
    localStorage.setItem(seenFeaturesKey, JSON.stringify(nextSeen));
  }

  useEffect(() => {
    const t = setTimeout(() => setEntered(true), 60);
    return () => clearTimeout(t);
  }, []);

  /* the alumni survey comes only AFTER an admin verifies the account —
     verification first, then the modal opens for the survey */
  useEffect(() => {
    if (role === "alumni" && me && me.verificationStatus === "verified" && !me.surveyCompleted && !surveyDismissed) {
      setSurveyModalOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, me, surveyDismissed]);

  async function handleSurveySubmit(data) {
    if (!safeMe) return false;
    const saved = await actions.submitSurvey(data);
    if (!saved) return false;
    goToFeature(data.employed === "Unemployed" ? "Career Tools" : "Job Alignment");
    return true;
  }

  async function handleModalSubmit(data) {
    const saved = await handleSurveySubmit(data);
    if (!saved) return false;
    setSurveyModalOpen(false);
    setSurveyDismissed(true);
    return true;
  }

  function goToFeature(title) {
    if (title !== active) setNavigationHistory((history) => [...history, active]);
    markFeatureSeen(title);
    if (role === "admin" && title === "Manage Notifications") markNotificationsRead();
    setActive(title);
  }

  function goBack() {
    if (navigationHistory.length === 0) return;
    const previous = navigationHistory[navigationHistory.length - 1];
    setNavigationHistory((history) => history.slice(0, -1));
    markFeatureSeen(previous);
    setActive(previous);
  }

  const surveyedCount = alumni.filter((a) => a.surveyCompleted).length;
  const pendingVerifications = alumni.filter((a) => a.verificationStatus === "pending").length;
  const verifiedCount = alumni.filter((a) => a.verificationStatus === "verified").length;
  const totalRsvps = events.reduce((sum, e) => sum + (e.rsvpCount ?? e.rsvps.length), 0);
  const activeJobCount = jobs.filter((job) => job.isActive !== false).length;
  const matchedJobs = jobs.filter((job) => job.isActive !== false
    && job.skills.some((skill) => safeMe.skills.some((mySkill) => (
      String(mySkill).toLowerCase() === String(skill).toLowerCase()
    )))).length;

  const STATS = {
    admin: [
      { label: "Total alumni", value: String(alumni.length), icon: "users" },
      { label: "Pending verifications", value: String(pendingVerifications), icon: "shield" },
      { label: "Verified alumni", value: String(verifiedCount), icon: "check" },
      { label: "Open job postings", value: String(activeJobCount), icon: "brief" },
    ],
    alumni: [
      { label: "Profile completeness", value: `${Math.min(100, 30 + safeMe.skills.length * 15 + (safeMe.surveyCompleted ? 25 : 0))}%`, icon: "id" },
      { label: "Matched openings", value: String(matchedJobs), icon: "brief" },
      { label: "Upcoming events", value: String(events.length), icon: "calendar" },
      { label: "Survey status", value: safeMe.surveyCompleted ? "Done" : "Pending", icon: "doc" },
    ],
  };

  function getBadge(title) {
    if (seenFeatures.includes(title) && !(title === "Manage Notifications" && unreadNotificationCount > 0)) return null;
    if (role === "admin") {
      if (title === "Login & Verification") {
        return pendingVerifications;
      }
      if (title === "Manage User Accounts") return alumni.length;
      if (title === "View Alumni Information") return alumni.length;
      if (title === "View Survey Results") return surveyedCount;
      if (title === "Manage Notifications") return unreadNotificationCount;
      if (title === "Career Tools & Job Postings") return activeJobCount;
      if (title === "Manage Event Posting") return totalRsvps;
    } else {
      if (title === "Job Alignment" || title === "Career Tools") return matchedJobs;
      if (title === "Events & Activities") return events.length;
      if (title === "Complete the Alumni Survey") return safeMe.surveyCompleted ? "Done" : "Pending";
    }
    return null;
  }

  const mySurveyHistory = surveyResponses
    .filter((response) => response.userId && response.userId === safeMe.userId)
    .sort((a, b) => new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0));
  const myEmployabilityPrediction = employabilityPredictions.find((prediction) => prediction.userId === safeMe.userId);

  function renderPanel(title) {
    if (role === "admin") {
      switch (title) {
        case "Dashboard":
          return <AdminDashboardOverview alumni={alumni} jobs={jobs} events={events} notifications={notifications} onNavigate={goToFeature} />;
        case "Login & Verification":
          return (
            <LoginAndVerificationPanel
              alumni={alumni}
              verificationDocuments={verificationDocuments}
              onApprove={actions.approveAlumni}
              onReject={actions.rejectAlumni}
            />
          );
        case "Manage User Accounts":
          return (
            <ManageUsersPanel
              alumni={alumni}
              onAdd={actions.addAlumni}
              onUpdate={actions.updateAlumni}
              onRemove={actions.removeAlumni}
            />
          );
        case "View Alumni Information":
          return <AlumniInfoPanel alumni={alumni} skillsHistory={skillsHistory} verificationDocuments={verificationDocuments} />;
        case "View Survey Results":
          return <SurveyResultsPanel alumni={alumni} surveyResponses={surveyResponses} />;
        case "Manage Notifications":
          return (
            <NotifyComposerPanel
              notifications={notifications}
              onSend={actions.sendNotification}
              onUpdate={actions.updateNotification}
              onDelete={actions.deleteNotification}
            />
          );
        case "Career Tools & Job Postings":
          return (
            <JobsAdminPanel
              jobs={jobs}
              onAdd={actions.addJob}
              onUpdate={actions.updateJob}
              onToggleActive={actions.toggleJobActive}
            />
          );
        case "AI Analytics":
          return (
            <AnalyticsPanel
              alumni={alumni}
              jobs={jobs}
              surveyResponses={surveyResponses}
              analyticsRuns={analyticsRuns}
              curriculumCourses={curriculumCourses}
              alignmentLabels={alignmentLabels}
              onAnalyticsSaved={actions.addAnalyticsRun}
              onSaveEmployabilityPredictions={actions.saveEmployabilityPredictions}
            />
          );
        case "Reports & Exports":
          return (
            <ReportsPanel
              alumni={alumni}
              jobs={jobs}
              surveyResponses={surveyResponses}
              alignmentLabels={alignmentLabels}
            />
          );
        case "Manage Curriculum":
          return (
            <CurriculumDataPanel
              alumni={alumni}
              courses={curriculumCourses}
              alignmentLabels={alignmentLabels}
              onAddCourse={actions.addCurriculumCourse}
              onUpdateCourse={actions.updateCurriculumCourse}
              onRemoveCourse={actions.removeCurriculumCourse}
              onSaveAlignmentLabel={actions.saveAlignmentLabel}
            />
          );
        case "Activity Log":
          return <AdminActivityLogsPanel adminActivityLogs={adminActivityLogs} alumni={alumni} />;
        case "Manage Event Posting":
          return (
            <EventsAdminPanel
              events={events}
              onAdd={actions.addEvent}
              onRemove={actions.removeEvent}
              onRefreshResponses={actions.refreshEventResponses}
            />
          );
        default:
          return null;
      }
    }
    switch (title) {
      case "Dashboard":
        return <AlumniDashboardOverview me={safeMe} jobs={jobs} events={events} notifications={notifications} onNavigate={goToFeature} />;
      case "Complete the Alumni Survey":
        return <SurveyFormPanel me={safeMe} onSubmit={handleSurveySubmit} surveyHistory={mySurveyHistory} />;
      case "Job Alignment":
        return <JobAlignmentPanel me={safeMe} alumni={alumni} surveyResponses={surveyResponses} />;
      case "Career Tools":
        return (
          <CareerToolsPanel
            jobs={jobs}
            alumni={alumni}
            courses={curriculumCourses}
            surveyResponses={surveyResponses}
            currentAlumnus={safeMe}
            employabilityPrediction={myEmployabilityPrediction}
          />
        );
      case "Events & Activities":
        return <EventsAlumniPanel events={events} onRsvp={actions.rsvpEvent} />;
      default:
        return null;
    }
  }

  const activeFeature = features.find((f) => f.title === active);

  return (
    <div className={`dash ${entered ? "in" : ""} ${role === "admin" ? "dash-admin" : ""}`}>
      {surveyModalOpen && role === "alumni" && me && me.verificationStatus === "verified" && !me.surveyCompleted && (
        <SurveyModal
          me={safeMe}
          email={email}
          onSubmit={handleModalSubmit}
          onSavePersonalDetails={actions.updateSelf}
          onClose={() => { setSurveyModalOpen(false); setSurveyDismissed(true); }}
        />
      )}
      {profileModalOpen && role === "alumni" && (
        <ProfileModal
          me={safeMe}
          email={email}
          latestSurveyStatus={mySurveyHistory[0]?.employed || safeMe.employed}
          latestSurvey={mySurveyHistory[0] || (safeMe.surveyCompleted ? safeMe : null)}
          onSave={actions.updateSelf}
          onClose={() => setProfileModalOpen(false)}
        />
      )}

      {mobileMenuOpen && (
        <button
          type="button"
          className="dash-menu-backdrop"
          aria-label="Close navigation menu"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      <DashboardSidebar
        role={role}
        me={safeMe}
        features={features}
        active={active}
        onSelect={(feature) => {
          goToFeature(feature);
          setMobileMenuOpen(false);
        }}
        getBadge={getBadge}
        canGoBack={navigationHistory.length > 0}
        onBack={goBack}
        onLogout={onLogout}
        menuOpen={mobileMenuOpen}
      />

      <main className="dash-main">
        <DashboardHeader
          role={role}
          name={name}
          me={safeMe}
          notifications={notifications}
          notifOpen={notifOpen}
          onToggleNotif={toggleNotifications}
          unreadCount={unreadNotificationCount}
          onGoto={goToFeature}
          onCloseNotif={() => setNotifOpen(false)}
          onOpenProfile={() => setProfileModalOpen(true)}
          menuOpen={mobileMenuOpen}
          onToggleMenu={() => setMobileMenuOpen((open) => !open)}
          isDashboardView={active === "Dashboard"}
        />

        {active === "Dashboard" && (
          <section className="stat-grid">
            {STATS[role].map((s, i) => (
              <div className="stat-card" style={{ "--i": i }} key={s.label}>
                <div className="stat-card-icon"><Icon name={s.icon} size={16} /></div>
                <div className="stat-card-body">
                  <p className="stat-value"><AnimatedNumber value={s.value} start /></p>
                  <p className="stat-label">{s.label}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {activeFeature && (
          <section className="detail-panel" key={activeFeature.title}>
            <div className="detail-icon"><Icon name={activeFeature.icon} size={24} /></div>
            <div className="detail-body">
              <h3>{activeFeature.title}</h3>
              <p>{activeFeature.text}</p>
              {renderPanel(activeFeature.title)}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}