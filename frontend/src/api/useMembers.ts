import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listMembers, addMember, removeMember } from "./members";

const membersKey = (projectId: number) => ["members", projectId] as const;

export function useProjectMembers(projectId: number) {
  return useQuery({
    queryKey: membersKey(projectId),
    queryFn: () => listMembers(projectId),
  });
}

export function useAddMember(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => addMember(projectId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: membersKey(projectId) }),
  });
}

export function useRemoveMember(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => removeMember(projectId, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: membersKey(projectId) }),
  });
}
