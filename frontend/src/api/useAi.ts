import { useMutation } from "@tanstack/react-query";
import { parseTasksFromText, parseTasksFromPhoto } from "./ai";

// Диктування → чернетка.
export function useParseFromText() {
  return useMutation({
    mutationFn: ({ projectId, transcript }: { projectId: number; transcript: string }) =>
      parseTasksFromText(projectId, transcript),
  });
}

// Фото → чернетка.
export function useParseFromPhoto() {
  return useMutation({
    mutationFn: ({ projectId, image }: { projectId: number; image: File }) =>
      parseTasksFromPhoto(projectId, image),
  });
}
