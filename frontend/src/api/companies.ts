import { apiClient } from "./client";

export type CompanyType = "SELF_EMPLOYED" | "COMPANY";

export type Company = {
  id: number;
  name: string;
  type: CompanyType;
  createdBy: number;
  createdAt: string;
  updatedAt: string;
};

export async function ensureCurrentCompany(input: {
  name: string;
  type: CompanyType;
}): Promise<Company> {
  const { data } = await apiClient.put<Company>("/api/companies/current", input);
  return data;
}
