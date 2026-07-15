import { apiClient } from "./client";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "CANCELED";
export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export const TASK_PRIORITIES: TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

export type Task = {
  id: number;
  projectId: number;
  stageId: number | null;
  title: string;
  description: string | null;
  assigneeUserId: number | null;
  createdByUserId: number;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
};

export type UpdateTaskInput = {
  title: string;
  description?: string;
  stageId?: number | null;
  priority?: TaskPriority;
  dueDate?: string | null;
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

// completedWithinDays (опційно): повертати завершені задачі лише за останні N днів
// (активні - завжди). Без нього - усі задачі.
export async function listProjectTasks(
  projectId: number,
  completedWithinDays?: number,
): Promise<Task[]> {
  const { data } = await apiClient.get<Task[]>(`/api/projects/${projectId}/tasks`, {
    params: completedWithinDays != null ? { completedWithinDays } : undefined,
  });
  return data;
}

export type TaskCounts = {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
};

export async function getProjectTaskCounts(projectId: number): Promise<TaskCounts> {
  const { data } = await apiClient.get<TaskCounts>("/api/tasks/count", {
    params: { projectId },
  });
  return data;
}

export async function createTask(input: CreateTaskInput): Promise<Task> {
  const { data } = await apiClient.post<Task>("/api/tasks", input);
  return data;
}

export async function updateTask(taskId: number, input: UpdateTaskInput): Promise<Task> {
  const { data } = await apiClient.put<Task>(`/api/tasks/${taskId}`, input);
  return data;
}

export async function updateTaskStatus(taskId: number, status: TaskStatus): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/api/tasks/${taskId}/status`, { status });
  return data;
}

export async function assignTask(taskId: number, assigneeUserId: number | null): Promise<Task> {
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
