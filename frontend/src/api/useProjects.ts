import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listProjects,
  getProject,
  createProject,
  changeProjectManager,
  getProjectMetrics,
  type CreateProjectInput,
} from "./projects";

const PROJECTS_KEY = ["projects"] as const;

export function useProjectMetrics() {
  return useQuery({
    queryKey: ["project-metrics"],
    queryFn: getProjectMetrics,
  });
}

export function useProjects() {
  return useQuery({
    queryKey: PROJECTS_KEY,
    queryFn: () => listProjects(),
  });
}

export function useProject(id: number) {
  return useQuery({
    queryKey: ["project", id],
    queryFn: () => getProject(id),
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectInput) => createProject(input),
    onSuccess: () => {
      // після створення оновлюємо список
      qc.invalidateQueries({ queryKey: PROJECTS_KEY });
    },
  });
}

export function useChangeManager(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (managerUserId: number) => changeProjectManager(id, managerUserId),
    onSuccess: () => {
      // оновлюємо деталі проєкту і список (видимість могла змінитись)
      qc.invalidateQueries({ queryKey: ["project", id] });
      qc.invalidateQueries({ queryKey: PROJECTS_KEY });
    },
  });
}
