import { apiClient } from "./client";
import type { TaskPriority } from "./tasks";

// Чернетка, яку повертає ai-service (Claude structured output). Стейджі — лише
// назви; таски посилаються на стейдж за назвою (stage="" якщо без стейджа).
export type DraftStage = { name: string };

export type DraftTask = {
  title: string;
  description: string;
  priority: TaskPriority;
  stage: string;
};

export type AiDraft = {
  stages: DraftStage[];
  tasks: DraftTask[];
};

// Надиктований у браузері текст → чернетка.
export async function parseTasksFromText(
  transcript: string,
  existingStages: string[],
): Promise<AiDraft> {
  const { data } = await apiClient.post<AiDraft>("/api/ai/tasks/from-text", {
    transcript,
    existingStages,
  });
  return data;
}

// Фото → чернетка (Claude vision).
export async function parseTasksFromPhoto(
  image: File,
  existingStages: string[],
): Promise<AiDraft> {
  const form = new FormData();
  form.append("image", image);
  existingStages.forEach((name) => form.append("existingStages", name));

  // Content-Type: null — щоб браузер сам виставив multipart/form-data з boundary.
  const { data } = await apiClient.post<AiDraft>("/api/ai/tasks/from-photo", form, {
    headers: { "Content-Type": null },
  });
  return data;
}
