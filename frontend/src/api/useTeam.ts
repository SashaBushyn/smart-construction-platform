import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCompanyTeam,
  updateCompanyMember,
  updateCompanyMemberStatus,
  type CompanyMemberStatus,
} from "./team";

const TEAM_KEY = ["company-team"] as const;

export function useCompanyTeam() {
  return useQuery({ queryKey: TEAM_KEY, queryFn: getCompanyTeam });
}

export function useUpdateCompanyMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      userId,
      fullName,
      email,
    }: {
      userId: number;
      fullName: string;
      email: string;
    }) => updateCompanyMember(userId, { fullName, email }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TEAM_KEY }),
  });
}

export function useUpdateCompanyMemberStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, status }: { userId: number; status: CompanyMemberStatus }) =>
      updateCompanyMemberStatus(userId, status),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TEAM_KEY }),
  });
}
