export default function VerificationDocumentPreview({ document }) {
  const isImage = /\.(jpe?g|png)$/i.test(document.fileName || "");

  return (
    <div className="verification-document-preview">
      {isImage && (
        <a
          className="verification-document-thumbnail"
          href={document.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open full-size ${document.documentType} image`}
        >
          <img src={document.url} alt={`${document.documentType} document`} loading="lazy" />
        </a>
      )}
      <div className="verification-document-details">
        <div className="list-item-sub">{document.documentType}</div>
        <a href={document.url} target="_blank" rel="noopener noreferrer">
          {isImage ? "Open full-size image" : document.fileName}
        </a>
      </div>
    </div>
  );
}
