import { apiClient } from "./client";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export const TASK_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export type Task = {
  id: number;
  projectId: number;
  stageId: number | null;
  title: string;
  description: string | null;
  assigneeUserId: number | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
};

export type CreateTaskInput = {
  projectId: number;
  stageId?: number | null;
  title: string;
  description?: string;
  assigneeUserId?: number | null;
  priority?: TaskPriority;
  dueDate?: string | null;
};

export async function listProjectTasks(projectId: number): Promise<Task[]> {
  const { data } = await apiClient.get<Task[]>(`/api/projects/${projectId}/tasks`);
  return data;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const { data } = await apiClient.post<Task>("/api/tasks", input);
  return data;
}

export async function updateTaskStatus(taskId: number, status: TaskStatus): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/api/tasks/${taskId}/status`, { status });
  return data;
}

export async function assignTask(taskId: number, assigneeUserId: number): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/api/tasks/${taskId}/assign`, { assigneeUserId });
  return data;
}

// Бінарне завершення (чек-лист воркера): true → DONE, false → повернути в TODO.
export async function completeTask(taskId: number, completed: boolean): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/api/tasks/${taskId}/complete`, { completed });
  return data;
}

export async function deleteTask(taskId: number): Promise<void> {
  await apiClient.delete(`/api/tasks/${taskId}`);
}
