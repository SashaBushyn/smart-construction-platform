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
  projectId: number,
  transcript: string,
): Promise<AiDraft> {
  const { data } = await apiClient.post<AiDraft>(
    `/api/ai/projects/${projectId}/tasks/from-text`,
    { transcript },
  );
  return data;
}

// Фото → чернетка через активний backend AI provider.
export async function parseTasksFromPhoto(
  projectId: number,
  image: File,
): Promise<AiDraft> {
  const form = new FormData();
  form.append("image", image);

  // Content-Type: null — щоб браузер сам виставив multipart/form-data з boundary.
  const { data } = await apiClient.post<AiDraft>(
    `/api/ai/projects/${projectId}/tasks/from-photo`,
    form,
    { headers: { "Content-Type": null } },
  );
  return data;
}
