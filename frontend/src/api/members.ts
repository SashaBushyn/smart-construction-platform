import { apiClient } from "./client";

export type ProjectMember = {
  id: number;
  userId: number;
  createdAt: string;
};

export type AvailableWorker = {
  userId: number;
};

export async function listMembers(projectId: number): Promise<ProjectMember[]> {
  const { data } = await apiClient.get<ProjectMember[]>(`/api/projects/${projectId}/members`);
  return data;
}

export async function listAvailableWorkers(projectId: number): Promise<AvailableWorker[]> {
  const { data } = await apiClient.get<AvailableWorker[]>(
    `/api/projects/${projectId}/members/available`,
  );
  return data;
}

export async function addMember(projectId: number, userId: number): Promise<ProjectMember> {
  const { data } = await apiClient.post<ProjectMember>(`/api/projects/${projectId}/members`, {
    userId,
  });
  return data;
}

export async function removeMember(projectId: number, userId: number): Promise<void> {
  await apiClient.delete(`/api/projects/${projectId}/members/${userId}`);
}
