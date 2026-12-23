import { useInView } from "../../hooks/useInView";
import Icon from "../ui/Icon";

export default function LandingAbout() {
  const [ref, inView] = useInView();
  return (
    <section
      className="lp-section about-section"
      ref={ref}
      style={{ opacity: inView ? 1 : 0, transition: "opacity 0.6s var(--ease)" }}
    >
      <div className="about-copy">
        <span className="lp-eyebrow">About the system</span>
        <h2>Built for one job: keep the Alumni Tracer honest.</h2>
        <p>
          IT and CS alumni can keep their employment and skills information current through tracer
          surveys. The Alumni Affairs Office reviews registrations before restricted account features
          become available.
        </p>
        <p>
          The system records survey history, provides an individual rule-based job-alignment estimate,
          and lets alumni browse job postings and events published by the office.
        </p>
      </div>
      <div className="about-visual">
        <div className="about-visual-row">
          <div className="about-visual-icon"><Icon name="shield" size={17} /></div>
          <div className="about-visual-text"><b>Verified accounts only</b><span>Admin review before survey access</span></div>
        </div>
        <div className="about-visual-row">
          <div className="about-visual-icon"><Icon name="chart" size={17} /></div>
          <div className="about-visual-text"><b>Individual alignment estimate</b><span>Based on reported employment, role, and recognized skills</span></div>
        </div>
        <div className="about-visual-row">
          <div className="about-visual-icon"><Icon name="brief" size={17} /></div>
          <div className="about-visual-text"><b>AAO-published job postings</b><span>Review openings and their listed requirements</span></div>
        </div>
      </div>
    </section>
  );
}