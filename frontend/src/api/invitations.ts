import { apiClient } from "./client";

export type Invitation = {
  id: number;
  email: string;
  companyId: number;
  companyName: string;
  projectId: number | null;
  projectName: string | null;
  status: "PENDING" | "ACCEPTED" | "REVOKED";
  expiresAt: string;
};

export type CreatedInvitation = {
  invitation: Invitation;
  token: string;
};

export async function createInvitation(projectId: number, email: string): Promise<CreatedInvitation> {
  const { data } = await apiClient.post<CreatedInvitation>(
    `/api/projects/${projectId}/invitations`,
    { email },
  );
  return data;
}

export async function createCompanyInvitation(input: {
  email: string;
  projectId: number | null;
}): Promise<CreatedInvitation> {
  const { data } = await apiClient.post<CreatedInvitation>(
    "/api/companies/current/invitations",
    input,
  );
  return data;
}

export async function getInvitation(token: string): Promise<Invitation> {
  const { data } = await apiClient.get<Invitation>(`/api/invitations/${token}`);
  return data;
}

export async function acceptInvitation(token: string): Promise<Invitation> {
  const { data } = await apiClient.post<Invitation>(`/api/invitations/${token}/accept`);
  return data;
}
