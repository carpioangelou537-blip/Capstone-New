import { useEffect, useMemo, useRef, useState } from "react";
import { analyzeCareerData, isMlServiceConfigured } from "../../lib/mlService";
import { analyzeInBrowser, rankJobMatches } from "../../lib/browserMl";
import { insertAiAnalyticsRun } from "../../lib/supabaseService";
import Icon from "../ui/Icon";

export default function MLInsights({
  alumni,
  jobs,
  courses = [],
  alignmentLabels = [],
  surveyResponses = [],
  currentAlumnus,
  employabilityPrediction,
  onAnalyticsSaved,
  onSaveEmployabilityPredictions,
}) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [visibleBestJobsCount, setVisibleBestJobsCount] = useState(8);
  const [visibleAlignmentCount, setVisibleAlignmentCount] = useState(8);
  const [visibleCartPredictionCount, setVisibleCartPredictionCount] = useState(8);
  const [visibleEmployabilityCount, setVisibleEmployabilityCount] = useState(8);
  const [saveMessage, setSaveMessage] = useState("");
  const onAnalyticsSavedRef = useRef(onAnalyticsSaved);
  const onSaveEmployabilityPredictionsRef = useRef(onSaveEmployabilityPredictions);
  const lastSavedPayloadRef = useRef("");
  onAnalyticsSavedRef.current = onAnalyticsSaved;
  onSaveEmployabilityPredictionsRef.current = onSaveEmployabilityPredictions;
  const payload = useMemo(
    () => JSON.stringify({ alumni, jobs, courses, alignmentLabels, surveyResponses }),
    [alumni, jobs, courses, alignmentLabels, surveyResponses],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setSaveMessage("");
    setVisibleBestJobsCount(8);
    setVisibleAlignmentCount(8);
    setVisibleCartPredictionCount(8);
    setVisibleEmployabilityCount(8);
    const data = JSON.parse(payload);
    async function applyAnalysisResult(analysisResult) {
      setResult(analysisResult);
      if (currentAlumnus || lastSavedPayloadRef.current === payload) return;
      lastSavedPayloadRef.current = payload;
      setSaveMessage("Saving analytics snapshot…");
      const { techniques = {} } = analysisResult;
      const summarizeModel = (model) => ({
        status: model?.status || "unavailable",
        sampleCount: model?.sampleCount || 0,
        ...(model?.metrics ? { metrics: model.metrics } : {}),
        ...(model?.clusterCount != null ? { clusterCount: model.clusterCount } : {}),
        ...(model?.silhouetteScore != null ? { silhouetteScore: model.silhouetteScore } : {}),
      });
      const predictionCounts = (predictions = []) => predictions.reduce((counts, prediction) => {
        counts[prediction.predicted] = (counts[prediction.predicted] || 0) + 1;
        return counts;
      }, {});
      const alignmentScores = techniques.tfidfCosine?.jobCourseAlignment || [];
      const employabilityPredictions = techniques.logisticRegression?.populationPredictions || [];
      const summary = {
        nlp: {
          jobsProcessed: techniques.nlp?.jobsProcessed || 0,
          skillsExtracted: techniques.nlp?.skillsExtracted || 0,
          coursesProcessed: techniques.nlp?.coursesProcessed || 0,
          courseSkillsExtracted: techniques.nlp?.courseSkillsExtracted || 0,
        },
        tfidfCosine: {
          jobMatchCount: techniques.tfidfCosine?.jobMatches?.length || 0,
          courseMatchCount: techniques.tfidfCosine?.courseMatches?.length || 0,
          jobCourseAlignmentCount: alignmentScores.length,
          averageJobCourseAlignment: alignmentScores.length
            ? Number((alignmentScores.reduce((sum, item) => sum + item.score, 0) / alignmentScores.length).toFixed(4))
            : null,
          recommendationCount: techniques.tfidfCosine?.recommendations?.length || 0,
        },
        cart: {
          ...summarizeModel(techniques.cart),
          predictedClassCounts: predictionCounts(techniques.cart?.populationPredictions),
        },
        kmeans: {
          ...summarizeModel(techniques.kmeans),
          clusters: (techniques.kmeans?.clusters || []).map((cluster) => ({
            cluster: cluster.cluster,
            memberCount: cluster.memberCount,
            employmentCounts: cluster.employmentCounts,
            topSkills: cluster.topSkills,
            underskilledSkills: cluster.underskilledSkills,
          })),
        },
        logisticRegression: {
          ...summarizeModel(techniques.logisticRegression),
          predictedOutcomeCounts: predictionCounts(employabilityPredictions),
          averageEmployabilityEstimate: employabilityPredictions.length
            ? Number((employabilityPredictions.reduce((sum, item) => sum + item.employedProbability, 0)
              / employabilityPredictions.length).toFixed(4))
            : null,
        },
      };
      try {
        const saved = await insertAiAnalyticsRun({
          analysisMode: analysisResult.analysisMode || "browser",
          sampleCount: analysisResult.sampleCount || 0,
          sourceCounts: {
            verifiedAlumni: data.alumni.filter((alumnus) => alumnus.verificationStatus === "verified").length,
            jobs: data.jobs.length,
            courses: data.courses.length,
            manuallyLabeledAlumni: data.alignmentLabels.length,
            surveyResponses: data.surveyResponses.length,
          },
          analysisData: summary,
        });
        onAnalyticsSavedRef.current?.(saved);
        setSaveMessage("AI analytics snapshot saved.");
        if (techniques.logisticRegression?.status === "trained") {
          try {
            await onSaveEmployabilityPredictionsRef.current?.(
              saved.id,
              techniques.logisticRegression.populationPredictions || [],
            );
          } catch (predictionError) {
            setSaveMessage(`Analytics saved, but employability predictions could not be saved: ${predictionError.message || "database request failed."}`);
          }
        }
      } catch (saveError) {
        lastSavedPayloadRef.current = "";
        console.error("Could not save the AI analytics snapshot.", saveError);
        setSaveMessage(`Could not save AI analytics: ${saveError.message || "database request failed."}`);
      }
    }
    const analysis = isMlServiceConfigured()
      ? analyzeCareerData(data, controller.signal)
      : Promise.resolve().then(() => analyzeInBrowser(data));
    analysis
      .then(applyAnalysisResult)
      .catch((requestError) => {
        if (requestError.name === "AbortError") return;
        try {
          return applyAnalysisResult(analyzeInBrowser(data));
        } catch (fallbackError) {
          setError(`Python service failed (${requestError.message}); browser analysis failed (${fallbackError.message}).`);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [payload, currentAlumnus]);

  if (loading) {
    return <div className="overview-block-title" style={{ marginTop: 18 }}>Analyzing skills and job matches…</div>;
  }
  if (error) {
    return <div className="list-item" role="status" style={{ marginTop: 18 }}>{error}</div>;
  }

  const techniques = result.techniques;
  const alumniNameById = new Map(alumni.map((person) => [String(person.id || ""), person.name]));
  const personId = String(currentAlumnus?.id || "");
  const userId = currentAlumnus?.userId || "";
  const ownMatches = currentAlumnus
    ? techniques.tfidfCosine.jobMatches.filter(
      (item) => (personId && item.alumniId === personId) || (userId && item.userId === userId),
    )
    : [];
  const matches = currentAlumnus
    ? ownMatches
    : techniques.tfidfCosine.jobMatches;
  const rankedMatches = rankJobMatches(matches);
  const recommendations = currentAlumnus ? rankedMatches.slice(0, 5) : [];
  const jobsById = new Map(jobs.map((job) => [String(job.id), job]));
  const bestJobs = !currentAlumnus
    ? jobs.map((job) => {
      const matchesForJob = rankedMatches.filter((match) => match.jobId === String(job.id));
      const relevantMatches = rankJobMatches(matchesForJob);
      const average = relevantMatches.length
        ? relevantMatches.reduce((sum, match) => sum + match.score, 0) / relevantMatches.length
        : 0;
      return { job, average, matchedAlumni: relevantMatches.length };
    }).filter((item) => item.matchedAlumni > 0).sort((left, right) => right.average - left.average)
    : [];

  return (
    <div style={{ marginTop: 20 }}>
      <section>
        <div className="overview-block-title">
          {currentAlumnus ? "Your recommended jobs" : "Job analytics · best-fit openings"}
        </div>
        <p className="list-item-sub" style={{ margin: "0 0 10px", lineHeight: 1.5 }}>
          Match score weights TF-IDF profile similarity at 70% and exact required-skill coverage at 30%. It is a ranking—not a probability of getting hired. Zero-evidence matches are excluded.
        </p>
        {currentAlumnus && recommendations.length === 0 && (
          <p className="list-item-sub">No relevant job matches yet. Complete your skills profile or check again when suitable jobs are posted.</p>
        )}
        {!currentAlumnus && bestJobs.length === 0 && (
          <p className="list-item-sub">No job postings currently have enough profile overlap to recommend to alumni.</p>
        )}
        {currentAlumnus && recommendations.length > 0 && <div className="list-block">
        {recommendations.map((match) => {
          const job = jobsById.get(match.jobId);
          return (
            <div className="list-item" key={`${match.alumniId}-${match.jobId}`}>
              <div className="list-item-main">
                <div className="list-item-title">{match.title}</div>
                <div className="list-item-sub">
                  {match.skillCoverage === null
                    ? `Text similarity ${Math.round(match.score * 100)}%`
                    : `Match score ${Math.round(match.score * 100)}% · ${match.matchedSkills.length} of ${match.matchedSkills.length + match.missingSkills.length} required skills matched`}
                </div>
                {match.matchedSkills.length > 0 && (
                  <div className="list-item-sub">Matched: {match.matchedSkills.join(", ")}</div>
                )}
                {match.missingSkills.length > 0 && (
                  <div className="list-item-sub">Skills to build: {match.missingSkills.join(", ")}</div>
                )}
                {job?.link && (
                  <a href={job.link} target="_blank" rel="noopener noreferrer" className="notif-goto" style={{ marginTop: 8, display: "inline-flex" }}>
                    <Icon name="arrow" size={12} /> Visit posting
                  </a>
                )}
              </div>
            </div>
          );
        })}
        </div>}
        {!currentAlumnus && bestJobs.length > 0 && <div className="list-block">
        {bestJobs.slice(0, visibleBestJobsCount).map(({ job, average, matchedAlumni }) => (
          <div className="list-item" key={job.id}>
            <div className="list-item-main">
              <div className="list-item-title">{job.title}</div>
              <div className="list-item-sub">{job.company} · matched {matchedAlumni} verified alumni</div>
            </div>
            <span className="pill ok">Avg. match {Math.round(average * 100)}%</span>
          </div>
        ))}
        </div>}
        {!currentAlumnus && visibleBestJobsCount < bestJobs.length && (
          <button
            type="button"
            className="btn-ghost"
            style={{ marginTop: 10 }}
            onClick={() => setVisibleBestJobsCount((count) => count + 8)}
          >
            Show more
          </button>
        )}
      </section>
      <div className="list-item-sub" style={{ marginTop: 8 }}>
        NLP extracted {techniques.nlp.skillsExtracted} skills from current job postings.
      </div>
      {!currentAlumnus && (
        <>
          <section style={{ marginTop: 18 }}>
            <div className="overview-block-title">Job-course alignment · TF-IDF + cosine</div>
            <p className="list-item-sub" style={{ marginBottom: 8, lineHeight: 1.5 }}>
              Scores range from 0 to 1 and compare job descriptions and required skills against curriculum competencies and syllabus topics.
            </p>
            {techniques.tfidfCosine.jobCourseAlignment.length === 0 ? (
              <p className="list-item-sub">Add curriculum courses and job postings to calculate alignment scores.</p>
            ) : (
              <div className="list-block">
                {techniques.tfidfCosine.jobCourseAlignment.slice(0, visibleAlignmentCount).map((match) => (
                  <div className="list-item" key={`${match.jobId}-${match.courseId}`}>
                    <div className="list-item-main">
                      <div className="list-item-title">{match.jobTitle} ↔ {match.courseTitle}</div>
                      <div className="list-item-sub">{match.program || "IT/CS curriculum"}</div>
                    </div>
                    <span className="pill ok">{Number(match.score).toFixed(2)} / 1</span>
                  </div>
                ))}
                {techniques.tfidfCosine.jobCourseAlignment.length > visibleAlignmentCount && (
                  <button type="button" className="btn-ghost" onClick={() => setVisibleAlignmentCount((count) => count + 8)}>
                    Show more job-course scores ({techniques.tfidfCosine.jobCourseAlignment.length - visibleAlignmentCount} remaining)
                  </button>
                )}
              </div>
            )}
          </section>

          <section style={{ marginTop: 18 }}>
            <div className="overview-block-title">Career alignment classes · CART decision tree</div>
            <p className="list-item-sub" style={{ marginBottom: 8, lineHeight: 1.5 }}>
              Training labels come only from the admin-entered Aligned / Partially Aligned / Not Aligned records. Metrics use stratified cross-validation.
            </p>
            {techniques.cart.status === "trained" ? (
              <>
                <div className="list-item-sub">
                  {techniques.cart.sampleCount} labeled alumni · {techniques.cart.crossValidationFolds}-fold CV ·
                  {" "}{Math.round(techniques.cart.metrics.accuracy * 100)}% CV accuracy
                </div>
                <div className="chip-row" style={{ marginTop: 8 }}>
                  {Object.entries(techniques.cart.classCounts).map(([label, count]) => (
                    <span className="chip" key={label}>{label}: {count}</span>
                  ))}
                </div>
                <div className="list-block" style={{ marginTop: 8 }}>
                  {(techniques.cart.populationPredictions || []).slice(0, visibleCartPredictionCount).map((prediction) => (
                    <div className="list-item" key={prediction.userId || prediction.alumniId}>
                      <div className="list-item-main">
                        <div className="list-item-title">{alumniNameById.get(prediction.alumniId) || "Alumnus"}</div>
                        <div className="list-item-sub">Predicted: {prediction.predicted}</div>
                      </div>
                      {prediction.confidence != null && <span className="pill muted">{Math.round(prediction.confidence * 100)}% confidence</span>}
                    </div>
                  ))}
                  {(techniques.cart.populationPredictions || []).length > visibleCartPredictionCount && (
                    <button type="button" className="btn-ghost" onClick={() => setVisibleCartPredictionCount((count) => count + 8)}>
                      Show more alumni classifications
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="list-item-sub">{techniques.cart.message || "Add enough manual labels across the classes to train CART."}</p>
            )}
          </section>

          <section style={{ marginTop: 18 }}>
            <div className="overview-block-title">Employment clusters · K-Means</div>
            {techniques.kmeans.status !== "trained" ? (
              <p className="list-item-sub">{techniques.kmeans.message || "Insufficient profile variation to form clusters."}</p>
            ) : (
              <div className="list-block">
                {techniques.kmeans.clusters.map((cluster) => (
                  <div className="list-item" key={cluster.cluster}>
                    <div className="list-item-main">
                      <div className="list-item-title">Cluster {cluster.cluster + 1} · {cluster.memberCount} alumni</div>
                      <div className="list-item-sub">
                        Employment: {Object.entries(cluster.employmentCounts).map(([label, count]) => `${label} ${count}`).join(" · ")}
                        {cluster.averageYearsExperience != null && ` · avg. ${cluster.averageYearsExperience} years`}
                        {cluster.averageGraduationYear != null && ` · avg. grad year ${cluster.averageGraduationYear}`}
                      </div>
                      {cluster.topSkills.length > 0 && (
                        <div className="list-item-sub">Common skills: {cluster.topSkills.map((item) => item.skill).join(", ")}</div>
                      )}
                      <div className="list-item-sub">
                        {cluster.underskilledSkills.length
                          ? `Most common job-skill gaps: ${cluster.underskilledSkills.map((item) => `${item.skill} (${item.alumniMissing} missing)`).join(", ")}`
                          : "No identified gaps against current job-posting skills."}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section style={{ marginTop: 18 }}>
            <div className="overview-block-title">Employability prediction · Logistic Regression</div>
            {techniques.logisticRegression.status === "trained" ? (
              <>
                <p className="list-item-sub" style={{ marginBottom: 8 }}>
                  {techniques.logisticRegression.sampleCount} historical employment records ·
                  {" "}{Math.round(techniques.logisticRegression.metrics.accuracy * 100)}% stratified CV accuracy.
                  Probabilities are estimates, not hiring guarantees.
                </p>
                <div className="list-block">
                  {(techniques.logisticRegression.populationPredictions || []).slice(0, visibleEmployabilityCount).map((prediction) => (
                    <div className="list-item" key={prediction.userId || prediction.alumniId}>
                      <div className="list-item-main">
                        <div className="list-item-title">{alumniNameById.get(prediction.alumniId) || "Alumnus"}</div>
                        <div className="list-item-sub">Predicted outcome: {prediction.predicted}</div>
                      </div>
                      <span className="pill muted">{Math.round(prediction.employedProbability * 100)}% estimated employability</span>
                    </div>
                  ))}
                  {(techniques.logisticRegression.populationPredictions || []).length > visibleEmployabilityCount && (
                    <button type="button" className="btn-ghost" onClick={() => setVisibleEmployabilityCount((count) => count + 8)}>
                      Show more predictions
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className="list-item-sub">{techniques.logisticRegression.message || "Need enough labeled employment outcomes to train this model."}</p>
            )}
          </section>
        </>
      )}
      {currentAlumnus && (
        <section style={{ marginTop: 16 }}>
          <div className="overview-block-title">Predictive employability insight</div>
          {employabilityPrediction ? (
            <>
              <div className="list-item">
                <div className="list-item-main">
                  <div className="list-item-title">Model estimate: {Math.round(employabilityPrediction.employedProbability * 100)}%</div>
                  <div className="list-item-sub">Predicted outcome: {employabilityPrediction.predictedStatus}</div>
                </div>
                <span className="pill muted">
                  {employabilityPrediction.generatedAt
                    ? `Updated ${new Date(employabilityPrediction.generatedAt).toLocaleDateString()}`
                    : "Historical model estimate"}
                </span>
              </div>
              <p className="list-item-sub" style={{ marginTop: 8, lineHeight: 1.5 }}>
                This estimate uses historical alumni employment outcomes, program, graduation year, and reported skills. It is not a hiring guarantee.
              </p>
            </>
          ) : (
            <p className="list-item-sub">
              A predictive estimate will appear after the administrator has enough historical employment records to train and save the model.
            </p>
          )}
        </section>
      )}
      {saveMessage && <div className="list-item-sub" role="status" style={{ marginTop: 6 }}>{saveMessage}</div>}
    </div>
  );
}
