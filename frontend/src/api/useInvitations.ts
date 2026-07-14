import { useMutation, useQuery } from "@tanstack/react-query";
import { createCompanyInvitation, getInvitation } from "./invitations";

export function useInvitation(token: string | undefined) {
  return useQuery({
    queryKey: ["invitation", token],
    queryFn: () => getInvitation(token!),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useCreateCompanyInvitation() {
  return useMutation({
    mutationFn: createCompanyInvitation,
  });
}
