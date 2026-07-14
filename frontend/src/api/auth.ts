import { apiClient } from "./client";

export type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  expiresIn: number;
};

export type RegisterResponse = {
  id: number;
  email: string;
  fullName: string;
  role: string;
  createdAt: string;
};

export type Role = "ADMIN" | "HEAD_MANAGER" | "MANAGER" | "WORKER" | "CUSTOMER";

export async function login(email: string, password: string): Promise<LoginResponse> {
  const { data } = await apiClient.post<LoginResponse>("/api/auth/login", { email, password });
  return data;
}

// Роль не передається: публічна реєстрація створює власника workspace як MANAGER.
export async function register(input: {
  email: string;
  password: string;
  fullName: string;
}): Promise<RegisterResponse> {
  const { data } = await apiClient.post<RegisterResponse>("/api/auth/register", input);
  return data;
}

export async function registerFromInvitation(input: {
  email: string;
  password: string;
  fullName: string;
  invitationToken: string;
}): Promise<RegisterResponse> {
  const { data } = await apiClient.post<RegisterResponse>("/api/auth/register/invite", input);
  return data;
}
