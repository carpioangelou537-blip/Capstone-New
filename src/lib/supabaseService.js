import { supabase } from "../supabaseClient";

/* ------------------------------ auth --------------------------------- */

export async function signUp(email, password, metadata) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
  return { user: data?.user || null, session: data?.session || null, identities: data?.identities || [], error };
}

export async function signIn(email, password) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  return { user: data?.user || null, session: data?.session || null, error };
}

export async function requestPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin,
  });
  return { error };
}

export async function updatePassword(password) {
  const { data, error } = await supabase.auth.updateUser({ password });
  return { user: data?.user || null, error };
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  return { error };
}

export async function getSessionUser() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session?.user || null;
}

export async function updateAuthEmail(email) {
  const { data, error } = await supabase.auth.updateUser({ email });
  return { user: data?.user || null, error };
}

export function onAuthChange(callback) {
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
    callback(session?.user || null, event);
  });

  return data?.subscription || null;
}

const TABLES = {
  alumni: "alumni",
  jobs: "jobs",
  events: "events",
  notifications: "notifications",
  surveyResponses: "survey_responses",
  skillsHistory: "alumni_skills_history",
  skillRecommendations: "skill_recommendations",
  adminActivityLogs: "admin_activity_logs",
  verificationDocuments: "verification_documents",
  aiAnalyticsRuns: "ai_analytics_runs",
  curriculumCourses: "curriculum_courses",
  alumniAlignmentLabels: "alumni_alignment_labels",
  employabilityPredictions: "employability_predictions",
};

const RESOURCE_FETCH_TIMEOUT_MS = 30000;
let sessionRefreshPromise = null;

async function refreshSessionOnce() {
  if (!sessionRefreshPromise) {
    sessionRefreshPromise = supabase.auth.refreshSession()
      .then(({ data, error }) => {
        if (error) throw error;
        if (!data.session) throw new Error("Supabase did not return a refreshed session.");
        return data.session;
      })
      .finally(() => {
        sessionRefreshPromise = null;
      });
  }
  return sessionRefreshPromise;
}

async function fetchResourceWithTimeout(fetchResource, retryAfterRefresh = true) {
  let timeoutId;
  try {
    return await Promise.race([
      fetchResource(),
      new Promise((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error(`Supabase request timed out after ${RESOURCE_FETCH_TIMEOUT_MS / 1000} seconds.`)),
          RESOURCE_FETCH_TIMEOUT_MS,
        );
      }),
    ]);
  } catch (error) {
    if (retryAfterRefresh && /JWT issued at future/i.test(error.message || "")) {
      await refreshSessionOnce();
      return fetchResourceWithTimeout(fetchResource, false);
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

const ALUMNUS_COLUMN_MAP = {
  name: "full_name",
  email: "email",
  program: "program",
  gradYear: "grad_year",
  dateOfBirth: "date_of_birth",
  address: "address",
  contactNumber: "contact_number",
  employed: "employed",
  jobTitle: "job_title",
  companyName: "company_name",
  businessName: "business_name",
  years: "years",
  skills: "skills",
  surveyCompleted: "survey_completed",
  avatar: "avatar_url",
  verificationStatus: "verification_status",
  schoolId: "school_id",
  isSelf: "is_self",
};

function alumnusToRow(rec) {
  const row = {};
  for (const [appKey, dbKey] of Object.entries(ALUMNUS_COLUMN_MAP)) {
    if (Object.prototype.hasOwnProperty.call(rec, appKey) && rec[appKey] !== undefined) {
      row[dbKey] = appKey === "dateOfBirth" && rec[appKey] === ""
        ? null
        : rec[appKey];
    }
  }
  if (rec.userId !== undefined) {
    row.user_id = rec.userId;
  }
  return row;
}

function rowToAlumnus(row) {
  return {
    id: row.id,
    userId: row.user_id,
    role: row.role || "alumni",
    name: row.full_name,
    email: row.email || "",
    program: row.program,
    gradYear: row.grad_year != null ? String(row.grad_year) : "",
    dateOfBirth: row.date_of_birth || "",
    address: row.address || "",
    contactNumber: row.contact_number || "",
    employed: row.employed || "Unknown",
    jobTitle: row.job_title || "",
    companyName: row.company_name || "",
    businessName: row.business_name || "",
    years: row.years || "",
    skills: Array.isArray(row.skills) ? row.skills : [],
    surveyCompleted: Boolean(row.survey_completed),
    avatar: row.avatar_url || null,
    verificationStatus: row.verification_status || "pending",
    schoolId: row.school_id || "",
    isSelf: Boolean(row.is_self),
    createdAt: row.created_at || null,
  };
}

function jobToRow(rec) {
  return {
    id: rec.id,
    title: rec.title,
    company: rec.company,
    description: rec.description || "",
    skills: rec.skills || [],
    link: rec.link || "",
    employment_type: rec.employmentType || "Not specified",
    is_active: rec.isActive !== false,
  };
}

function rowToJob(row) {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    description: row.description || "",
    skills: Array.isArray(row.skills) ? row.skills : [],
    link: row.link || "",
    employmentType: row.employment_type || "Not specified",
    isActive: row.is_active !== false,
  };
}

function eventToRow(rec) {
  return {
    id: rec.id,
    title: rec.title,
    description: rec.description || "",
    date: rec.date,
    rsvps: rec.rsvps || [],
  };
}

function rowToEvent(row) {
  const legacyRsvps = Array.isArray(row.rsvps) ? row.rsvps : [];
  return {
    id: row.id,
    title: row.title,
    description: row.description || "",
    date: row.date,
    rsvps: legacyRsvps,
    legacyRsvps,
    rsvpResponses: [],
    rsvpCount: legacyRsvps.length,
    myRsvp: null,
  };
}

function notificationToRow(rec) {
  return { id: rec.id, text: rec.text, date: rec.date, target: rec.target || null, link: rec.link || null };
}

function rowToNotification(row) {
  return { id: row.id, text: row.text, date: row.date, target: row.target || null, link: row.link || "" };
}

function surveyToRow(rec) {
  return {
    id: rec.id,
    user_id: rec.userId || null,
    employed: rec.employed || "Unknown",
    job_title: rec.jobTitle || "",
    company_name: rec.companyName || "",
    business_name: rec.businessName || "",
    years: rec.years || "",
    skills: rec.skills || [],
    submitted_at: rec.submittedAt || null,
    updated_at: rec.updatedAt || null,
  };
}

function rowToSurvey(row) {
  return {
    id: row.id,
    userId: row.user_id,
    employed: row.employed || "Unknown",
    jobTitle: row.job_title || "",
    companyName: row.company_name || "",
    businessName: row.business_name || "",
    years: row.years || "",
    skills: Array.isArray(row.skills) ? row.skills : [],
    submittedAt: row.submitted_at || null,
    updatedAt: row.updated_at || null,
  };
}

function skillsToRow(rec) {
  return {
    id: rec.id,
    user_id: rec.userId || null,
    skills: rec.skills || [],
    snapshot_date: rec.snapshotDate || null,
  };
}

function rowToSkills(row) {
  return { id: row.id, userId: row.user_id, skills: Array.isArray(row.skills) ? row.skills : [], snapshotDate: row.snapshot_date || null };
}

function recommendationToRow(rec) {
  return {
    id: rec.id,
    user_id: rec.userId || null,
    skill: rec.skill || "",
    demand: rec.demand != null ? rec.demand : 0,
    reason: rec.reason || "",
    created_at: rec.createdAt || null,
  };
}

function rowToRecommendation(row) {
  return {
    id: row.id,
    userId: row.user_id,
    skill: row.skill || "",
    demand: row.demand != null ? row.demand : 0,
    reason: row.reason || "",
    createdAt: row.created_at || null,
  };
}

function activityToRow(rec) {
  return {
    id: rec.id,
    admin_user_id: rec.adminUserId || null,
    action: rec.action || "",
    detail: rec.detail || "",
    created_at: rec.createdAt || null,
  };
}

function rowToActivity(row) {
  return {
    id: row.id,
    adminUserId: row.admin_user_id,
    action: row.action || "",
    detail: row.detail || "",
    createdAt: row.created_at || null,
  };
}

function curriculumCourseToRow(course) {
  return {
    title: course.title,
    program: course.program,
    description: course.description || "",
    competencies: course.competencies || [],
    created_by: course.createdBy || null,
  };
}

function rowToCurriculumCourse(row) {
  return {
    id: row.id,
    title: row.title,
    program: row.program,
    description: row.description || "",
    competencies: Array.isArray(row.competencies) ? row.competencies : [],
    createdAt: row.created_at || null,
  };
}

function rowToAlignmentLabel(row) {
  return {
    userId: row.user_id,
    label: row.label,
    labeledBy: row.labeled_by,
    labeledAt: row.labeled_at || null,
  };
}

/* ------------------------------- reads ------------------------------- */

export async function fetchAlumni(userId, isAdmin = false) {
  const columns = [
    "id",
    "user_id",
    "role",
    "full_name",
    "email",
    "program",
    "grad_year",
    "date_of_birth",
    "address",
    "contact_number",
    "employed",
    "job_title",
    "company_name",
    "business_name",
    "years",
    "skills",
    "survey_completed",
    "avatar_url",
    "verification_status",
    "school_id",
    "is_self",
    "created_at",
  ].join(",");
  const makeQuery = () => supabase.from(TABLES.alumni).select(columns).neq("role", "admin");

  if (!isAdmin && userId) {
    const { data, error } = await makeQuery().eq("user_id", userId).limit(1);
    if (error) throw error;
    return (data || []).map(rowToAlumnus);
  }

  const { data, error } = await makeQuery().limit(1000);
  if (error) throw error;
  return (data || [])
    .map(rowToAlumnus)
    .sort((left, right) => String(left.createdAt || "").localeCompare(String(right.createdAt || "")));
}

export async function fetchMyAlumnus(userId) {
  const { data, error } = await supabase
    .from(TABLES.alumni)
    .select("*")
    .eq("user_id", userId)
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToAlumnus(data) : null;
}

/* find an old row created before login-linking existed (user_id null) that
   belongs to this name, so sign-in can claim it instead of stacking a new
   pending account on top */
export async function findUnlinkedAlumnusByName(name) {
  const { data, error } = await supabase
    .from(TABLES.alumni)
    .select("*")
    .is("user_id", null)
    .eq("full_name", name)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data ? rowToAlumnus(data) : null;
}

export async function fetchJobs(isAdmin = false) {
  const { data, error } = await supabase
    .from(TABLES.jobs)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const jobs = (data || []).map(rowToJob);
  return isAdmin ? jobs : jobs.filter((job) => job.isActive);
}

export async function fetchEvents() {
  const { data, error } = await supabase
    .from(TABLES.events)
    .select("*")
    .order("date", { ascending: true });
  if (error) throw error;
  return (data || []).map(rowToEvent);
}

export async function fetchEventResponses(userId, isAdmin = false) {
  if (isAdmin) {
    const { data, error } = await supabase.rpc("get_event_rsvp_details");
    if (error) throw error;
    return (data || []).map((row) => ({
      event_id: row.event_id,
      user_id: row.user_id,
      response: row.response,
      full_name: row.full_name,
    }));
  }

  let query = supabase
    .from("posts_response")
    .select("event_id,user_id,response");
  query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return data || [];
}

export async function fetchEventRsvpCounts() {
  const { data, error } = await supabase.rpc("get_event_rsvp_counts");
  if (error) throw error;
  return data || [];
}

export async function fetchNotifications() {
  const { data, error } = await supabase
    .from(TABLES.notifications)
    .select("*")
    .order("date", { ascending: false });
  if (error) throw error;
  return (data || []).map(rowToNotification);
}

export async function fetchSurveyResponses(userId, isAdmin = false) {
  let query = supabase
    .from(TABLES.surveyResponses)
    .select("*")
    .order("updated_at", { ascending: false });
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(rowToSurvey);
}

export async function fetchSkillsHistory(userId, isAdmin = false) {
  let query = supabase
    .from(TABLES.skillsHistory)
    .select("*")
    .order("snapshot_date", { ascending: false });
  if (!isAdmin) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map(rowToSkills);
}

export async function fetchSkillRecommendations() {
  const { data, error } = await supabase
    .from(TABLES.skillRecommendations)
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(rowToRecommendation);
}

export async function fetchAdminActivityLogs() {
  const { data, error } = await supabase
    .from(TABLES.adminActivityLogs)
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data || []).map(rowToActivity);
}

export async function fetchVerificationDocuments(userId, isAdmin = false) {
  let query = supabase
    .from(TABLES.verificationDocuments)
    .select("id,user_id,document_type,file_name,storage_path,created_at")
    .order("created_at", { ascending: false });
  if (!isAdmin && userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return Promise.all((data || []).map(async (row) => {
    const { data: signed, error: signedError } = await supabase.storage
      .from("verification-documents")
      .createSignedUrl(row.storage_path, 3600);
    if (signedError) throw signedError;
    return {
      id: row.id,
      userId: row.user_id,
      documentType: row.document_type,
      fileName: row.file_name,
      storagePath: row.storage_path,
      createdAt: row.created_at,
      url: signed.signedUrl,
    };
  }));
}

export async function uploadVerificationDocument(userId, file, documentType) {
  const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${userId}/${crypto.randomUUID()}-${safeFileName}`;
  const { error: uploadError } = await supabase.storage
    .from("verification-documents")
    .upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from(TABLES.verificationDocuments)
    .insert({
      user_id: userId,
      document_type: documentType,
      file_name: file.name,
      storage_path: storagePath,
    })
    .select("id,user_id,document_type,file_name,storage_path,created_at")
    .single();
  if (error) {
    const { error: cleanupError } = await supabase.storage
      .from("verification-documents")
      .remove([storagePath]);
    if (cleanupError) console.error("Could not remove an orphaned verification document.", cleanupError);
    throw error;
  }
  return data;
}

export async function fetchAiAnalyticsRuns() {
  const { data, error } = await supabase
    .from(TABLES.aiAnalyticsRuns)
    .select("id,analysis_mode,sample_count,source_counts,analysis_data,created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw error;
  return (data || []).map((row) => ({
    id: row.id,
    analysisMode: row.analysis_mode,
    sampleCount: row.sample_count,
    sourceCounts: row.source_counts || {},
    analysisData: row.analysis_data || {},
    createdAt: row.created_at,
  }));
}

export async function fetchCurriculumCourses() {
  const { data, error } = await supabase
    .from(TABLES.curriculumCourses)
    .select("*")
    .order("program", { ascending: true })
    .order("title", { ascending: true });
  if (error) throw error;
  return (data || []).map(rowToCurriculumCourse);
}

export async function fetchAlumniAlignmentLabels() {
  const { data, error } = await supabase
    .from(TABLES.alumniAlignmentLabels)
    .select("user_id,label,labeled_by,labeled_at")
    .order("labeled_at", { ascending: false });
  if (error) throw error;
  return (data || []).map(rowToAlignmentLabel);
}

export async function fetchEmployabilityPredictions(userId, isAdmin = false) {
  let query = supabase
    .from(TABLES.employabilityPredictions)
    .select("user_id,analysis_run_id,predicted_status,employed_probability,generated_at")
    .order("generated_at", { ascending: false });
  if (!isAdmin && userId) query = query.eq("user_id", userId);
  const { data, error } = await query;
  if (error) throw error;
  return (data || []).map((row) => ({
    userId: row.user_id,
    analysisRunId: row.analysis_run_id,
    predictedStatus: row.predicted_status,
    employedProbability: Number(row.employed_probability),
    generatedAt: row.generated_at,
  }));
}

export async function upsertEmployabilityPredictions(runId, predictions) {
  const rows = predictions
    .filter((prediction) => prediction.userId && Number.isFinite(prediction.employedProbability))
    .map((prediction) => ({
      user_id: prediction.userId,
      analysis_run_id: runId,
      predicted_status: prediction.predicted,
      employed_probability: prediction.employedProbability,
      generated_at: new Date().toISOString(),
    }));
  if (!rows.length) return [];
  const { data, error } = await supabase
    .from(TABLES.employabilityPredictions)
    .upsert(rows, { onConflict: "user_id" })
    .select("user_id,analysis_run_id,predicted_status,employed_probability,generated_at");
  if (error) throw error;
  return (data || []).map((row) => ({
    userId: row.user_id,
    analysisRunId: row.analysis_run_id,
    predictedStatus: row.predicted_status,
    employedProbability: Number(row.employed_probability),
    generatedAt: row.generated_at,
  }));
}

export async function insertAiAnalyticsRun(run) {
  const { data, error } = await supabase
    .from(TABLES.aiAnalyticsRuns)
    .insert({
      analysis_mode: run.analysisMode,
      sample_count: run.sampleCount,
      source_counts: run.sourceCounts,
      analysis_data: run.analysisData,
    })
    .select("id,analysis_mode,sample_count,source_counts,analysis_data,created_at")
    .single();
  if (error) throw error;
  return {
    id: data.id,
    analysisMode: data.analysis_mode,
    sampleCount: data.sample_count,
    sourceCounts: data.source_counts || {},
    analysisData: data.analysis_data || {},
    createdAt: data.created_at,
  };
}

export async function fetchAll({ userId, isAdmin = false, onAlumniLoaded } = {}) {
  const resources = [
    ["alumni", () => fetchAlumni(userId, isAdmin)],
    ["jobs", () => fetchJobs(isAdmin)],
    ["events", fetchEvents],
    ["eventResponses", () => fetchEventResponses(userId, isAdmin)],
    ["eventRsvpCounts", fetchEventRsvpCounts],
    ["notifications", fetchNotifications],
    ["surveyResponses", () => fetchSurveyResponses(userId, isAdmin)],
    ["skillsHistory", () => fetchSkillsHistory(userId, isAdmin)],
    ...(isAdmin ? [["adminActivityLogs", fetchAdminActivityLogs]] : []),
    ["verificationDocuments", () => fetchVerificationDocuments(userId, isAdmin)],
    ...(isAdmin ? [["aiAnalyticsRuns", fetchAiAnalyticsRuns]] : []),
    ["curriculumCourses", fetchCurriculumCourses],
    ...(isAdmin ? [["alignmentLabels", fetchAlumniAlignmentLabels]] : []),
    ["employabilityPredictions", () => fetchEmployabilityPredictions(userId, isAdmin)],
  ];
  const results = await Promise.all(resources.map(async ([name, fetchResource]) => {
    try {
      const data = await fetchResourceWithTimeout(fetchResource);
      if (name === "alumni") onAlumniLoaded?.(data, null);
      return [name, data, null];
    } catch (error) {
      return [name, [], { resource: name, message: error.message || "Database request failed." }];
    }
  }));
  const values = Object.fromEntries(results.map(([name, data]) => [name, data]));
  const errors = results.map(([, , error]) => error).filter(Boolean);
  const alumniByUserId = new Map(
    (values.alumni || []).filter((alumnus) => alumnus.userId).map((alumnus) => [alumnus.userId, alumnus]),
  );
  const responsesByEvent = new Map();
  (values.eventResponses || []).forEach((response) => {
    const responses = responsesByEvent.get(response.event_id) || [];
    responses.push({
      userId: response.user_id,
      name: response.full_name || alumniByUserId.get(response.user_id)?.name || "Alumni account",
      response: response.response,
    });
    responsesByEvent.set(response.event_id, responses);
  });
  const rsvpCounts = new Map(
    (values.eventRsvpCounts || []).map((row) => [row.event_id, Number(row.going_count)]),
  );
  const events = (values.events || []).map((event) => {
    const rsvpResponses = responsesByEvent.get(event.id) || [];
    const responseByUserId = new Map(rsvpResponses.map((response) => [response.userId, response]));
    const legacyRsvps = event.legacyRsvps || [];
    const effectiveLegacyRsvps = legacyRsvps.filter((name) => {
      const alumnus = [...alumniByUserId.values()].find((candidate) => candidate.name === name);
      return !alumnus || responseByUserId.get(alumnus.userId)?.response !== "not_going";
    });
    const goingNames = [
      ...effectiveLegacyRsvps,
      ...rsvpResponses.filter((response) => response.response === "going").map((response) => response.name),
    ];
    return {
      ...event,
      rsvps: [...new Set(goingNames)],
      rsvpResponses,
      rsvpCount: rsvpCounts.get(event.id) ?? new Set(goingNames).size,
      myRsvp: rsvpResponses.find((response) => response.userId === userId)?.response || null,
    };
  });
  return { ...values, events, errors };
}

/* ------------------------------ writes ------------------------------ */

export async function updateAlumnus(id, patch) {
  const row = alumnusToRow(patch);
  const { data, error } = await supabase
    .from(TABLES.alumni)
    .update(row)
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToAlumnus(data);
}

export async function insertAlumnus(rec) {
  const { data, error } = await supabase
    .from(TABLES.alumni)
    .insert(alumnusToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return rowToAlumnus(data);
}

export async function insertCurriculumCourse(course) {
  const { data, error } = await supabase
    .from(TABLES.curriculumCourses)
    .insert(curriculumCourseToRow(course))
    .select()
    .single();
  if (error) throw error;
  return rowToCurriculumCourse(data);
}

export async function deleteCurriculumCourse(id) {
  const { error } = await supabase.from(TABLES.curriculumCourses).delete().eq("id", id);
  if (error) throw error;
}

export async function updateCurriculumCourse(id, course) {
  const { data, error } = await supabase
    .from(TABLES.curriculumCourses)
    .update({
      title: course.title,
      program: course.program,
      description: course.description || "",
      competencies: course.competencies || [],
    })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToCurriculumCourse(data);
}

export async function upsertAlumniAlignmentLabel(userId, label, adminUserId) {
  const { data, error } = await supabase
    .from(TABLES.alumniAlignmentLabels)
    .upsert(
      { user_id: userId, label, labeled_by: adminUserId },
      { onConflict: "user_id" },
    )
    .select("user_id,label,labeled_by,labeled_at")
    .single();
  if (error) throw error;
  return rowToAlignmentLabel(data);
}

export async function deleteAlumnus(id) {
  const { error } = await supabase.from(TABLES.alumni).delete().eq("id", id);
  if (error) throw error;
}

export async function insertJob(rec) {
  const { data, error } = await supabase
    .from(TABLES.jobs)
    .insert(jobToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return rowToJob(data);
}

export async function updateJob(id, rec) {
  const { data, error } = await supabase
    .from(TABLES.jobs)
    .update(jobToRow(rec))
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return rowToJob(data);
}

export async function deleteJob(id) {
  const { error } = await supabase.from(TABLES.jobs).delete().eq("id", id);
  if (error) throw error;
}

export async function insertEvent(rec) {
  const { data, error } = await supabase
    .from(TABLES.events)
    .insert(eventToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteEvent(id) {
  const { error } = await supabase.from(TABLES.events).delete().eq("id", id);
  if (error) throw error;
}

export async function setEventRsvp(eventId, userId, response) {
  const { data, error } = await supabase
    .from("posts_response")
    .upsert(
      { event_id: eventId, user_id: userId, response },
      { onConflict: "event_id,user_id" },
    )
    .select("event_id,user_id,response")
    .single();
  if (error) throw error;
  return data;
}

export async function insertNotification(rec) {
  const { data, error } = await supabase
    .from(TABLES.notifications)
    .insert(notificationToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateNotification(id, rec) {
  const { data, error } = await supabase
    .from(TABLES.notifications)
    .update({ text: rec.text, target: rec.target || null, link: rec.link || null })
    .eq("id", id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function deleteNotification(id) {
  const { error } = await supabase.from(TABLES.notifications).delete().eq("id", id);
  if (error) throw error;
}

export async function insertSurveyResponse(rec) {
  const { data, error } = await supabase
    .from(TABLES.surveyResponses)
    .insert(surveyToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function insertSkillsHistory(rec) {
  const { data, error } = await supabase
    .from(TABLES.skillsHistory)
    .insert(skillsToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function replaceSkillRecommendations(userId, recs) {
  const { error } = await supabase.from(TABLES.skillRecommendations).delete().eq("user_id", userId);
  if (error) throw error;
  if (recs.length > 0) {
    const rows = recs.map((r) => recommendationToRow({ ...r, userId }));
    const { error: insertError } = await supabase.from(TABLES.skillRecommendations).insert(rows);
    if (insertError) throw insertError;
  }
}

export async function insertActivityLog(rec) {
  const { data, error } = await supabase
    .from(TABLES.adminActivityLogs)
    .insert(activityToRow(rec))
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function sendApprovalEmail(userId, email, name) {
  const { data, error } = await supabase.functions.invoke("send-approval-email", {
    body: { userId, email, name },
  });
  if (error) throw error;
  return data;
}