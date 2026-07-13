import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listProjectDocuments, listTaskDocuments, uploadDocument } from "./documents";

const docsKey = (projectId: number) => ["documents", projectId] as const;
const taskDocsKey = (taskId: number) => ["task-documents", taskId] as const;

export function useProjectDocuments(projectId: number) {
  return useQuery({
    queryKey: docsKey(projectId),
    queryFn: () => listProjectDocuments(projectId),
  });
}

export function useUploadDocument(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ file, taskId }: { file: File; taskId?: number }) =>
      uploadDocument(projectId, file, taskId),
    onSuccess: () => qc.invalidateQueries({ queryKey: docsKey(projectId) }),
  });
}

export function useTaskDocuments(taskId: number, enabled = true) {
  return useQuery({
    queryKey: taskDocsKey(taskId),
    queryFn: () => listTaskDocuments(taskId),
    enabled,
  });
}

// Завантаження фото до задачі: оновлюємо і список задачі, і список проєкту.
export function useUploadTaskPhoto(projectId: number, taskId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadDocument(projectId, file, taskId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: taskDocsKey(taskId) });
      qc.invalidateQueries({ queryKey: docsKey(projectId) });
    },
  });
}
