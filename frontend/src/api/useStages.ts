import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listStages,
  createStage,
  updateStage,
  deleteStage,
  type StageInput,
} from "./stages";

const stagesKey = (projectId: number) => ["stages", projectId] as const;

export function useStages(projectId: number) {
  return useQuery({
    queryKey: stagesKey(projectId),
    queryFn: () => listStages(projectId),
  });
}

export function useCreateStage(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: StageInput) => createStage(projectId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: stagesKey(projectId) }),
  });
}

export function useUpdateStage(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ stageId, input }: { stageId: number; input: StageInput }) =>
      updateStage(projectId, stageId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: stagesKey(projectId) }),
  });
}

export function useDeleteStage(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (stageId: number) => deleteStage(projectId, stageId),
    onSuccess: () => qc.invalidateQueries({ queryKey: stagesKey(projectId) }),
  });
}
