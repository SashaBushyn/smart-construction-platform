import { useRef, useState, type ChangeEvent } from "react";
import { useProjectDocuments, useUploadDocument } from "../api/useDocuments";
import { downloadDocument, type DocumentMeta } from "../api/documents";
import { getApiErrorMessage } from "../lib/errors";

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentsSection({ projectId }: { projectId: number }) {
  const docsQuery = useProjectDocuments(projectId);
  const uploadDoc = useUploadDocument(projectId);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const documents = docsQuery.data ?? [];

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      await uploadDoc.mutateAsync({ file });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to upload file"));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleDownload(doc: DocumentMeta) {
    setDownloadingId(doc.id);
    try {
      await downloadDocument(doc);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to download file"));
    } finally {
      setDownloadingId(null);
    }
  }

  return (
    <div>
      <section className="card">
        <h2>Upload document</h2>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileChange}
          disabled={uploadDoc.isPending}
        />
        {uploadDoc.isPending && <p className="muted">Uploading…</p>}
        {error && <p className="form-error">{error}</p>}
      </section>

      {docsQuery.isLoading && <p className="muted">Loading documents…</p>}
      {!docsQuery.isLoading && documents.length === 0 && (
        <p className="muted">No documents yet. Upload the first one above.</p>
      )}
      {documents.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>File</th>
              <th>Type</th>
              <th>Size</th>
              <th>Uploaded</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => (
              <tr key={doc.id}>
                <td>{doc.fileName}</td>
                <td>{doc.mimeType ?? "—"}</td>
                <td>{formatSize(doc.sizeBytes)}</td>
                <td>{new Date(doc.uploadedAt).toLocaleDateString()}</td>
                <td>
                  <button
                    type="button"
                    className="chip-button"
                    onClick={() => handleDownload(doc)}
                    disabled={downloadingId === doc.id}
                  >
                    {downloadingId === doc.id ? "…" : "Download"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
