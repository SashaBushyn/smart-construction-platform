import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listUsers, assignRole, listManagerCandidates, listWorkerUsers } from "./users";
import type { Role } from "./auth";

const USERS_KEY = ["users"] as const;
const MANAGER_CANDIDATES_KEY = ["manager-candidates"] as const;
// Активні працівники для резолву імен і dropdown-ів.
export function useWorkerUsers(userIds: number[]) {
  const ids = [...new Set(userIds)].sort((a, b) => a - b);
  return useQuery({
    queryKey: ["users-workers", ids],
    queryFn: () => listWorkerUsers(ids),
    enabled: ids.length > 0,
  });
}

export function useUsers() {
  return useQuery({
    queryKey: USERS_KEY,
    queryFn: listUsers,
  });
}

// Кандидати на менеджера. enabled - щоб не смикати ендпоінт для ролей без доступу (403).
export function useManagerCandidates(enabled: boolean) {
  return useQuery({
    queryKey: MANAGER_CANDIDATES_KEY,
    queryFn: listManagerCandidates,
    enabled,
  });
}

export function useAssignRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, role }: { id: number; role: Role }) => assignRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: USERS_KEY }),
  });
}
