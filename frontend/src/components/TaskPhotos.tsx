import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useTaskDocuments, useUploadTaskPhoto } from "../api/useDocuments";
import { fetchDocumentBlobUrl, type DocumentMeta } from "../api/documents";
import { getApiErrorMessage } from "../lib/errors";

// Одне прев'ю: тягне blob (з JWT) і показує <img>. Не-зображення - іконкою файлу.
function PhotoThumb({ doc }: { doc: DocumentMeta }) {
  const [url, setUrl] = useState<string | null>(null);
  const isImage = !!doc.mimeType?.startsWith("image/");

  useEffect(() => {
    if (!isImage) return;
    let active = true;
    let created: string | null = null;
    fetchDocumentBlobUrl(doc.id)
      .then((u) => {
        if (active) {
          created = u;
          setUrl(u);
        } else {
          window.URL.revokeObjectURL(u);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
      if (created) window.URL.revokeObjectURL(created);
    };
  }, [doc.id, isImage]);

  return (
    <div className="photo-thumb">
      {isImage ? (
        url ? (
          <img src={url} alt={doc.fileName} onClick={() => window.open(url, "_blank")} />
        ) : (
          <div className="photo-loading">…</div>
        )
      ) : (
        <div className="photo-file">📄</div>
      )}
      <span className="photo-name" title={doc.fileName}>
        {doc.fileName}
      </span>
    </div>
  );
}

export function TaskPhotos({
  taskId,
  projectId,
  canUpload,
}: {
  taskId: number;
  projectId: number;
  canUpload: boolean;
}) {
  const docsQuery = useTaskDocuments(taskId);
  const upload = useUploadTaskPhoto(projectId, taskId);
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);

  const docs = docsQuery.data ?? [];

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      await upload.mutateAsync(file);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to upload photo"));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      {canUpload && (
        <div className="photo-upload">
          <input ref={inputRef} type="file" accept="image/*" onChange={handleFile} disabled={upload.isPending} />
          {upload.isPending && <span className="muted">Uploading…</span>}
        </div>
      )}
      {error && <p className="form-error">{error}</p>}

      {docsQuery.isLoading && <p className="muted">Loading photos…</p>}
      {!docsQuery.isLoading && docs.length === 0 && <p className="muted">No photos yet.</p>}

      {docs.length > 0 && (
        <div className="photo-grid">
          {docs.map((d) => (
            <PhotoThumb key={d.id} doc={d} />
          ))}
        </div>
      )}
    </div>
  );
}
