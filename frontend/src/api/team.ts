import { apiClient } from "./client";
import type { Role } from "./auth";

export type CompanyRole = "OWNER" | "ADMIN" | "MANAGER" | "WORKER";
export type CompanyMemberStatus = "ACTIVE" | "DISABLED";

export type CompanyTeamMember = {
  userId: number;
  fullName: string;
  email: string;
  platformRole: Role;
  companyRole: CompanyRole;
  status: CompanyMemberStatus;
  joinedAt: string;
};

export type CompanyTeam = {
  companyId: number;
  companyName: string;
  companyType: "SELF_EMPLOYED" | "COMPANY";
  activeSeats: number;
  seatLimit: number | null;
  remainingSeats: number | null;
  members: CompanyTeamMember[];
};

export async function getCompanyTeam(): Promise<CompanyTeam> {
  const { data } = await apiClient.get<CompanyTeam>("/api/companies/current/team");
  return data;
}

export async function updateCompanyMember(
  userId: number,
  input: { fullName: string; email: string },
): Promise<CompanyTeamMember> {
  const { data } = await apiClient.patch<CompanyTeamMember>(
    `/api/companies/current/members/${userId}`,
    input,
  );
  return data;
}

export async function updateCompanyMemberStatus(
  userId: number,
  status: CompanyMemberStatus,
): Promise<CompanyTeamMember> {
  const { data } = await apiClient.patch<CompanyTeamMember>(
    `/api/companies/current/members/${userId}/status`,
    { status },
  );
  return data;
}
