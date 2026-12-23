export const CURRENT_YEAR = new Date().getFullYear();

export const PROGRAM_OPTIONS = ["BS Computer Science", "BS Information Technology"];

export const YEAR_OPTIONS = Array.from(
  { length: CURRENT_YEAR - 1990 + 1 },
  (_, i) => String(CURRENT_YEAR - i)
);

export const EMPLOYMENT_OPTIONS = ["Employed", "Self Employed", "Unemployed"];

export const SKILL_OPTIONS = [
  "JavaScript", "TypeScript", "Python", "Java", "C#", "PHP", "HTML/CSS",
  "React", "Node.js", "SQL", "Database Management", "UI/UX Design",
  "Networking", "Cybersecurity", "Cloud Computing", "Technical Support",
  "Project Management", "Communication", "Problem Solving",
];

export const VERIFICATION_DOCUMENT_TYPES = [
  "Certificate of Registration (COR)",
  "Certificate of Employment (COE)",
  "Student Portal",
  "Moodle",
  "Other",
];

export const ALIGNMENT_LABEL_OPTIONS = ["Aligned", "Partially Aligned", "Not Aligned"];

export const COURSE_KEYWORDS = [
  "developer", "programmer", "software", "web", "app", "application", "system", "systems",
  "network", "networking", "information technology", "database", "data", "cyber", "security",
  "cloud", "qa", "quality assurance", "tester", "engineer", "engineering", "support", "helpdesk",
  "help desk", "administrator", "admin", "analyst", "ui", "ux", "designer", "devops", "technician",
  "coder", "programming", "infrastructure", "technical",
];

export const ADMIN_FEATURES = [
  { icon: "grid", title: "Dashboard", text: "A quick overview of the alumni network — new activity and pending items surface here first." },
  { icon: "shield", title: "Login & Verification", text: "Review alumni registrations and their submitted verification documents." },
  { icon: "users", title: "Manage User Accounts", text: "Search, update, and manage verified alumni records." },
  { icon: "id", title: "View Alumni Information", text: "Browse alumni records — student details, employment history, and self-reported skills — in one monitored view." },
  { icon: "chart", title: "View Survey Results", text: "Search and review submitted tracer responses and employment details." },
  { icon: "bell", title: "Manage Notifications", text: "Send announcements, reminders, and alerts to alumni to keep engagement and response rates high." },
  { icon: "chart", title: "AI Analytics", text: "Review the available model metrics, clusters, predictions, and job-course alignment from verified alumni data." },
  { icon: "chart", title: "Reports & Exports", text: "Filter aggregate employment and labeled-alignment reports by program and graduation year; export CSV or PDF." },
  { icon: "doc", title: "Manage Curriculum", text: "Add and edit program courses, syllabus topics, competencies, and manual alignment labels." },
  { icon: "brief", title: "Career Tools & Job Postings", text: "Create, edit, activate, and deactivate AAO job postings with requirements and links." },
  { icon: "calendar", title: "Manage Event Posting", text: "Set up and announce alumni events, then track attendee responses through the Events Response System." },
  { icon: "clock", title: "Activity Log", text: "Review timestamped administrative changes and moderation actions." },
];

export function getAlumniFeatures() {
  return [
    { icon: "grid", title: "Dashboard", text: "A quick overview of your profile, matches, and updates — jump straight to any module from here." },
    { icon: "doc", title: "Complete the Alumni Survey", text: "Share your employment status and current skills for your tracer record." },
    { icon: "chart", title: "Job Alignment", text: "View an individual rule-based estimate based on your reported role and recognized skills." },
    { icon: "brief", title: "Career Tools", text: "Browse active job postings and see job matches, missing skills, and relevant curriculum recommendations." },
    { icon: "calendar", title: "Events & Activities", text: "Browse upcoming alumni events and respond — RSVP, decline, or leave feedback — through the Event Response System." },
  ];
}

export const LANDING_FEATURES = [
  { icon: "id", title: "Alumni Tracking", text: "One record per graduate — program, employment, and skills — kept current and easy to search." },
  { icon: "brief", title: "Career Tools", text: "Browse job openings published by the Alumni Affairs Office, with required skills and external links." },
  { icon: "doc", title: "Survey System", text: "A short employment survey that feeds every other module the moment it's submitted." },
  { icon: "chart", title: "Job Alignment", text: "View an individual rule-based estimate from reported employment and recognized skills; it is not a trained model." },
  { icon: "calendar", title: "Events & Activities", text: "Browse alumni events and record an RSVP." },
  { icon: "bell", title: "Alumni Updates", text: "Announcements, survey reminders, and events reach alumni the moment they're posted." },
];

export const HOW_IT_WORKS = [
  { title: "Register", text: "Alumni create an account with their program and graduation year." },
  { title: "Admin Verification", text: "The Alumni Affairs Office reviews and confirms each new registration." },
  { title: "Complete Survey", text: "Verified alumni report their employment status and current skills." },
  { title: "Use Alumni Tools", text: "Review your individual alignment estimate and browse AAO-posted jobs and events." },
];

export const NOTIFICATION_TARGETS = [
  "Complete the Alumni Survey",
  "Career Tools",
  "Job Alignment",
  "Events & Activities",
];