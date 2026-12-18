import { apiClient } from "./client";

export type ProjectContactType = "CLIENT" | "GENERAL_CONTRACTOR" | "BILLING" | "OTHER";

export const PROJECT_CONTACT_TYPES: ProjectContactType[] = [
  "CLIENT",
  "GENERAL_CONTRACTOR",
  "BILLING",
  "OTHER",
];

export type ProjectContact = {
  id: number;
  projectId: number;
  name: string;
  companyName: string | null;
  email: string;
  phone: string | null;
  type: ProjectContactType;
  primary: boolean;
  createdAt: string;
  updatedAt: string;
};

export type ProjectContactInput = {
  name: string;
  companyName?: string;
  email: string;
  phone?: string;
  type: ProjectContactType;
  primary: boolean;
};

export async function listProjectContacts(projectId: number): Promise<ProjectContact[]> {
  const { data } = await apiClient.get<ProjectContact[]>(`/api/projects/${projectId}/contacts`);
  return data;
}

export async function createProjectContact(
  projectId: number,
  input: ProjectContactInput,
): Promise<ProjectContact> {
  const { data } = await apiClient.post<ProjectContact>(
    `/api/projects/${projectId}/contacts`,
    input,
  );
  return data;
}

export async function updateProjectContact(
  projectId: number,
  contactId: number,
  input: ProjectContactInput,
): Promise<ProjectContact> {
  const { data } = await apiClient.put<ProjectContact>(
    `/api/projects/${projectId}/contacts/${contactId}`,
    input,
  );
  return data;
}

export async function deleteProjectContact(projectId: number, contactId: number): Promise<void> {
  await apiClient.delete(`/api/projects/${projectId}/contacts/${contactId}`);
}
