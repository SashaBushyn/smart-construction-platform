import { apiClient } from "./client";

export type ProjectStatus =
  | "PLANNED"
  | "IN_PROGRESS"
  | "ON_HOLD"
  | "COMPLETED"
  | "CANCELLED";

export const PROJECT_STATUSES: ProjectStatus[] = [
  "PLANNED",
  "IN_PROGRESS",
  "ON_HOLD",
  "COMPLETED",
  "CANCELLED",
];

export type Project = {
  id: number;
  name: string;
  address: string | null;
  customerName: string | null;
  status: ProjectStatus;
  createdBy: number;
  managerUserId: number;
  createdAt: string;
  updatedAt: string;
};

// project-service віддає список як Spring Page
type Page<T> = {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
};

export type CreateProjectInput = {
  name: string;
  address?: string;
  customerName?: string;
  status: ProjectStatus;
};

export async function listProjects(page = 0, size = 50): Promise<Page<Project>> {
  const { data } = await apiClient.get<Page<Project>>("/api/projects", {
    params: { page, size, sort: "createdAt,desc" },
  });
  return data;
}

export async function getProject(id: number): Promise<Project> {
  const { data } = await apiClient.get<Project>(`/api/projects/${id}`);
  return data;
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const { data } = await apiClient.post<Project>("/api/projects", input);
  return data;
}

export type UpdateProjectInput = {
  name: string;
  address?: string;
  customerName?: string;
  status: ProjectStatus;
};

export async function updateProject(id: number, input: UpdateProjectInput): Promise<Project> {
  const { data } = await apiClient.put<Project>(`/api/projects/${id}`, input);
  return data;
}

// Передача проєкту іншому менеджеру (ADMIN/HEAD_MANAGER).
export async function changeProjectManager(id: number, managerUserId: number): Promise<Project> {
  const { data } = await apiClient.patch<Project>(`/api/projects/${id}/manager`, { managerUserId });
  return data;
}

// Метрики дашборда: розподіл проєктів за статусами (з role-видимістю як у списку).
export type ProjectMetrics = {
  total: number;
  byStatus: Record<ProjectStatus, number>;
};

export async function getProjectMetrics(): Promise<ProjectMetrics> {
  const { data } = await apiClient.get<ProjectMetrics>("/api/projects/metrics");
  return data;
}
