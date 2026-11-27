import { useState } from "react";
import Icon from "../ui/Icon";
import VerificationDocumentPreview from "../ui/VerificationDocumentPreview";
import { VERIFICATION_DOCUMENT_TYPES } from "../../lib/constants";

export function PendingVerificationPage({ onLogout, documents = [], onUpload }) {
  const [documentType, setDocumentType] = useState(VERIFICATION_DOCUMENT_TYPES[0]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function submitDocument(event) {
    event.preventDefault();
    setUploadError("");
    if (!file) {
      setUploadError("Choose a PDF, JPG, or PNG document to upload.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setUploadError("The file must be 10 MB or smaller.");
      return;
    }
    setUploading(true);
    try {
      await onUpload(file, documentType);
      setFile(null);
      event.target.reset();
    } catch (error) {
      setUploadError(error.message || "The verification document could not be uploaded.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="status-page">
      <div className="status-card">
        <div className="status-icon pending"><Icon name="clock" size={30} /></div>
        <h2>Your account is under review</h2>
        <p><strong>Thanks for registering.</strong> The Alumni Affairs Office will review your account before granting access to the Alumni Survey and other restricted features.</p>
        <p style={{ fontSize: "0.8rem" }}>
          We’ll contact you by email once your account is approved. Please sign out and sign in again after receiving our message.
        </p>
        <div style={{ marginTop: 18, textAlign: "left" }}>
          <h3 style={{ marginBottom: 8 }}>Verification documents</h3>
          <p style={{ fontSize: "0.8rem", marginBottom: 12 }}>
            Upload supporting proof such as a COR, COE, student portal, or Moodle record. Files are private and visible only to you and authorized administrators.
          </p>
          <form onSubmit={submitDocument} className="panel-form">
            <label>Document type
              <select value={documentType} onChange={(event) => setDocumentType(event.target.value)}>
                {VERIFICATION_DOCUMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <label htmlFor="verification-document">Choose a document (PDF, JPG, or PNG; up to 10 MB)
              <input
                id="verification-document"
                className="verification-file-input"
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(event) => setFile(event.target.files?.[0] || null)}
              />
            </label>
            <p className="verification-file-hint" aria-live="polite">
              {file ? `Selected: ${file.name}` : "Choose a file from your device, then select Upload for verification."}
            </p>
            {uploadError && <p role="alert" style={{ color: "var(--color-error)", fontSize: "0.8rem" }}>{uploadError}</p>}
            <button type="submit" className="btn-primary" disabled={uploading}>
              {uploading ? "Uploading…" : "Upload for verification"}
            </button>
          </form>
          {documents.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <strong style={{ fontSize: "0.82rem" }}>Uploaded documents</strong>
              <ul style={{ paddingLeft: 20, marginTop: 6 }}>
                {documents.map((document) => (
                  <li key={document.id} style={{ fontSize: "0.8rem", marginTop: 4 }}>
                    <VerificationDocumentPreview document={document} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="status-actions">
          <button className="text-link" onClick={onLogout}>Sign out</button>
        </div>
      </div>
    </div>
  );
}

export function RejectedVerificationPage({ onLogout }) {
  return (
    <div className="status-page">
      <div className="status-card">
        <div className="status-icon rejected"><Icon name="x" size={26} /></div>
        <h2>Your registration was not approved.</h2>
        <p>The Alumni Affairs Office was unable to verify the details on your account, so access to the Alumni Survey and dashboard remains restricted.</p>
        <p style={{ fontSize: "0.8rem" }}>If you believe this is a mistake, please reach out to the Alumni Affairs Office directly.</p>
        <div className="status-actions">
          <button className="btn-ghost" style={{ color: "var(--maroon-deep)" }} onClick={onLogout}>
            <Icon name="logout" size={14} /> Sign out
          </button>
        </div>
      </div>
    </div>
  );
}