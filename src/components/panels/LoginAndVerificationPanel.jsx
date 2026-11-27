import { useState } from "react";
import Icon from "../ui/Icon";
import EmptyState from "../ui/EmptyState";
import { VerifyPill } from "../ui/Pills";
import VerificationDocumentPreview from "../ui/VerificationDocumentPreview";

export default function LoginAndVerificationPanel({
  alumni,
  verificationDocuments = [],
  onApprove,
  onReject,
}) {
  const [approvingIds, setApprovingIds] = useState(() => new Set());
  const [visiblePendingCount, setVisiblePendingCount] = useState(8);
  const [visibleReviewedCount, setVisibleReviewedCount] = useState(8);
  const pending = alumni.filter((a) => a.verificationStatus === "pending");
  const verified = alumni.filter((a) => a.verificationStatus === "verified").length;
  const reviewed = alumni.filter((a) => a.verificationStatus !== "pending");

  async function approve(id) {
    setApprovingIds((current) => new Set(current).add(id));
    try {
      await onApprove(id);
    } finally {
      setApprovingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="panel-block">
      <div className="access-check-row">
        <div className="access-check-item">
          <Icon name="key" size={16} />
          <span>The Alumni Affairs Office reviews new registrations. When an account is approved, an email is sent to the alumnus so they know they can sign in.</span>
        </div>
        <div className="access-check-stat">
          <b>{verified}</b>
          <span>verified account{verified === 1 ? "" : "s"} can sign in</span>
        </div>
      </div>

      <div className="overview-block-title" style={{ marginTop: 4 }}>
        Pending review ({pending.length})
      </div>
      <div className="list-block" style={{ marginBottom: 22 }}>
        {pending.length === 0 && <EmptyState icon="shield" text="No alumni waiting for verification — every registration has been reviewed." />}
        {pending.slice(0, visiblePendingCount).map((a) => (
          <div className="list-item" key={a.id}>
            <div className="list-item-main">
              <div className="list-item-title">
                {a.name}{a.isSelf ? " (You)" : ""}
                {a.userId && <span className="pill muted" style={{ marginLeft: 8 }}>Online account</span>}
              </div>
              <div className="list-item-sub">
                {a.program} · Class of {a.gradYear}
                {a.schoolId && ` · School ID ${a.schoolId}`}
                {a.email && ` · ${a.email}`}
              </div>
              {verificationDocuments
                .filter((document) => document.userId === a.userId)
                .map((document) => <VerificationDocumentPreview document={document} key={document.id} />)}
            </div>
            <div className="list-item-actions">
              <button
                className="btn-ghost"
                onClick={() => approve(a.id)}
                disabled={approvingIds.has(a.id)}
              >
                <Icon name="check" size={14} /> {approvingIds.has(a.id) ? "Approving…" : "Approve"}
              </button>
              <button className="btn-danger" onClick={() => onReject(a.id)} aria-label={`Reject ${a.name}`}>
                <Icon name="x" size={15} />
              </button>
            </div>
          </div>
        ))}
        {pending.length > visiblePendingCount && (
          <button type="button" className="btn-ghost" onClick={() => setVisiblePendingCount((count) => count + 8)}>
            View more pending ({pending.length - visiblePendingCount} remaining)
          </button>
        )}
      </div>

      <div className="overview-block-title">Reviewed accounts</div>
      <div className="table-wrap">
        <table className="data-table">
          <thead><tr><th>Name</th><th>Program</th><th>Year</th><th>Status</th></tr></thead>
          <tbody>
            {reviewed.slice(0, visibleReviewedCount).map((a) => (
              <tr key={a.id}>
                <td data-label="Name">
                  {a.name}{a.isSelf ? " (You)" : ""}{" "}
                  {a.userId && <span className="pill muted" style={{ marginLeft: 6, fontSize: "0.65rem", padding: "2px 8px" }}>online</span>}
                </td>
                <td data-label="Program">{a.program}</td>
                <td data-label="Year">{a.gradYear}</td>
                <td data-label="Status"><VerifyPill status={a.verificationStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reviewed.length > visibleReviewedCount && (
        <button type="button" className="btn-ghost" style={{ marginTop: 12 }} onClick={() => setVisibleReviewedCount((count) => count + 8)}>
          View more reviewed accounts ({reviewed.length - visibleReviewedCount} remaining)
        </button>
      )}

    </div>
  );
}