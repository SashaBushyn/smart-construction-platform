import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listProjectDocuments, uploadDocument } from "./documents";

const docsKey = (projectId: number) => ["documents", projectId] as const;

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
