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
