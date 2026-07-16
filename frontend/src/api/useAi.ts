import { useMutation } from "@tanstack/react-query";
import { parseTasksFromText, parseTasksFromPhoto } from "./ai";

// Диктування → чернетка.
export function useParseFromText() {
  return useMutation({
    mutationFn: ({ transcript, existingStages }: { transcript: string; existingStages: string[] }) =>
      parseTasksFromText(transcript, existingStages),
  });
}

// Фото → чернетка.
export function useParseFromPhoto() {
  return useMutation({
    mutationFn: ({ image, existingStages }: { image: File; existingStages: string[] }) =>
      parseTasksFromPhoto(image, existingStages),
  });
}
