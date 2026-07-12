import { apiClient } from "./client";

export type DocumentMeta = {
  id: number;
  projectId: number;
  taskId: number | null;
  fileName: string;
  mimeType: string | null;
  sizeBytes: number;
  uploadedBy: number;
  uploadedAt: string;
};

export async function listProjectDocuments(projectId: number): Promise<DocumentMeta[]> {
  const { data } = await apiClient.get<DocumentMeta[]>(`/api/projects/${projectId}/documents`);
  return data;
}

export async function uploadDocument(
  projectId: number,
  file: File,
  taskId?: number,
): Promise<DocumentMeta> {
  const form = new FormData();
  form.append("file", file);
  form.append("projectId", String(projectId));
  if (taskId != null) form.append("taskId", String(taskId));

  // Content-Type: null прибирає дефолтний application/json, щоб браузер сам виставив
  // multipart/form-data з коректним boundary (інакше бекенд не розпарсить multipart).
  const { data } = await apiClient.post<DocumentMeta>("/api/documents", form, {
    headers: { "Content-Type": null },
  });
  return data;
}

// Завантаження вимагає Authorization-заголовок, тому не можна просто <a href>.
// Тягнемо файл як blob (інтерцептор додасть токен), далі тригеримо скачування.
export async function downloadDocument(doc: DocumentMeta): Promise<void> {
  const { data } = await apiClient.get(`/api/documents/${doc.id}/download`, {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = doc.fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
