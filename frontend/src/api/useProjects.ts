import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listProjects, getProject, createProject, type CreateProjectInput } from "./projects";

const PROJECTS_KEY = ["projects"] as const;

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
