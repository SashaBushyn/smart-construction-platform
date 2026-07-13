import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listUsers, assignRole, listManagerCandidates, listBasicUsers } from "./users";
import type { Role } from "./auth";

const USERS_KEY = ["users"] as const;
const MANAGER_CANDIDATES_KEY = ["manager-candidates"] as const;
const BASIC_USERS_KEY = ["users-basic"] as const;

// Довідник усіх користувачів для резолву імен виконавців / вибору учасників.
export function useBasicUsers() {
  return useQuery({
    queryKey: BASIC_USERS_KEY,
    queryFn: listBasicUsers,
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
