import { apiClient } from "./client";
import type { ProjectStatus } from "./projects";

// Етапи повторно використовують той самий набір статусів, що й проєкти
export type StageStatus = ProjectStatus;

// Фільтр дошки задач за стейджем: усі / без стейджа / конкретний стейдж (id).
export type StageFilter = number | "all" | "none";

export type Stage = {
  id: number;
  projectId: number;
  name: string;
  stageOrder: number;
  status: StageStatus;
  plannedStartDate: string | null;
  plannedEndDate: string | null;
  actualStartDate: string | null;
  actualEndDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StageInput = {
  name: string;
  stageOrder: number;
  status: StageStatus;
  plannedStartDate?: string | null;
  plannedEndDate?: string | null;
  actualStartDate?: string | null;
  actualEndDate?: string | null;
};

export async function listStages(projectId: number): Promise<Stage[]> {
  const { data } = await apiClient.get<Stage[]>(`/api/projects/${projectId}/stages`);
  return data;
}

export async function createStage(projectId: number, input: StageInput): Promise<Stage> {
  const { data } = await apiClient.post<Stage>(`/api/projects/${projectId}/stages`, input);
  return data;
}

export async function updateStage(
  projectId: number,
  stageId: number,
  input: StageInput,
): Promise<Stage> {
  const { data } = await apiClient.put<Stage>(
    `/api/projects/${projectId}/stages/${stageId}`,
    input,
  );
  return data;
}

export async function deleteStage(projectId: number, stageId: number): Promise<void> {
  await apiClient.delete(`/api/projects/${projectId}/stages/${stageId}`);
}
