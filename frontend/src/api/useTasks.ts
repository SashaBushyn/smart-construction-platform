import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listProjectTasks,
  createTask,
  updateTaskStatus,
  assignTask,
  completeTask,
  deleteTask,
  type CreateTaskInput,
  type TaskStatus,
} from "./tasks";

const tasksKey = (projectId: number) => ["tasks", projectId] as const;

export function useProjectTasks(projectId: number) {
  return useQuery({
    queryKey: tasksKey(projectId),
    queryFn: () => listProjectTasks(projectId),
  });
}

export function useCreateTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useUpdateTaskStatus(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: number; status: TaskStatus }) =>
      updateTaskStatus(taskId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useAssignTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, assigneeUserId }: { taskId: number; assigneeUserId: number }) =>
      assignTask(taskId, assigneeUserId),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useCompleteTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, completed }: { taskId: number; completed: boolean }) =>
      completeTask(taskId, completed),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useDeleteTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => deleteTask(taskId),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}
