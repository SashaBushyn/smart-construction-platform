import { apiClient } from "./client";
import type { Role } from "./auth";

export type UserSummary = {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  enabled: boolean;
  createdAt: string;
};

export async function listUsers(): Promise<UserSummary[]> {
  const { data } = await apiClient.get<UserSummary[]>("/api/auth/users");
  return data;
}

export async function assignRole(id: number, role: Role): Promise<UserSummary> {
  const { data } = await apiClient.patch<UserSummary>(`/api/auth/users/${id}/role`, { role });
  return data;
}

// Кандидати на менеджера проєкту (MANAGER/HEAD_MANAGER) для dropdown-а передачі.
// Доступно ADMIN + HEAD_MANAGER.
export type ManagerOption = {
  id: number;
  fullName: string;
  role: Role;
};

export async function listManagerCandidates(): Promise<ManagerOption[]> {
  const { data } = await apiClient.get<ManagerOption[]>("/api/auth/users/managers");
  return data;
}

// Активні WORKER для вибору учасників та виконавців задач.
export async function listWorkerUsers(ids: number[]): Promise<ManagerOption[]> {
  const { data } = await apiClient.get<ManagerOption[]>("/api/auth/users/workers", {
    params: { ids: ids.join(",") },
  });
  return data;
}
