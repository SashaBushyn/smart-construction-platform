import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listProjectTasks,
  getProjectTaskCounts,
  createTask,
  updateTask,
  updateTaskStatus,
  assignTask,
  completeTask,
  deleteTask,
  type CreateTaskInput,
  type UpdateTaskInput,
  type Task,
  type TaskStatus,
} from "./tasks";

const tasksKey = (projectId: number) => ["tasks", projectId] as const;
const taskCountsKey = (projectId: number) => ["task-counts", projectId] as const;

export function useProjectTasks(projectId: number) {
  return useQuery({
    queryKey: tasksKey(projectId),
    queryFn: () => listProjectTasks(projectId),
  });
}

// Воркер-чек-лист: активні + завершені лише за останні N днів (не тягне всю історію).
export function useWorkerTasks(projectId: number, completedWithinDays: number) {
  return useQuery({
    queryKey: ["tasks", projectId, "checklist", completedWithinDays],
    queryFn: () => listProjectTasks(projectId, completedWithinDays),
    enabled: projectId > 0,
  });
}

// Лічильники задач проєкту (для прогрес-бару/підсумків без завантаження списку).
export function useProjectTaskCounts(projectId: number) {
  return useQuery({
    queryKey: taskCountsKey(projectId),
    queryFn: () => getProjectTaskCounts(projectId),
    enabled: projectId > 0,
  });
}

export function useCreateTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => createTask(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tasksKey(projectId) });
      qc.invalidateQueries({ queryKey: taskCountsKey(projectId) });
    },
  });
}

export function useUpdateTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, input }: { taskId: number; input: UpdateTaskInput }) =>
      updateTask(taskId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useUpdateTaskStatus(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, status }: { taskId: number; status: TaskStatus }) =>
      updateTaskStatus(taskId, status),
    onMutate: async ({ taskId, status }) => {
      await qc.cancelQueries({ queryKey: tasksKey(projectId) });
      const previousTasks = qc.getQueryData<Task[]>(tasksKey(projectId));
      qc.setQueryData<Task[]>(tasksKey(projectId), (current) =>
        current?.map((task) =>
          task.id === taskId
            ? {
                ...task,
                status,
                completedAt: status === "DONE" ? new Date().toISOString() : null,
              }
            : task,
        ),
      );
      return { previousTasks };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousTasks) {
        qc.setQueryData(tasksKey(projectId), context.previousTasks);
      }
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: tasksKey(projectId) });
      qc.invalidateQueries({ queryKey: taskCountsKey(projectId) });
    },
  });
}

export function useAssignTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, assigneeUserId }: { taskId: number; assigneeUserId: number | null }) =>
      assignTask(taskId, assigneeUserId),
    onSuccess: () => qc.invalidateQueries({ queryKey: tasksKey(projectId) }),
  });
}

export function useCompleteTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, completed }: { taskId: number; completed: boolean }) =>
      completeTask(taskId, completed),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tasksKey(projectId) });
      qc.invalidateQueries({ queryKey: taskCountsKey(projectId) });
    },
  });
}

export function useDeleteTask(projectId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (taskId: number) => deleteTask(taskId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: tasksKey(projectId) });
      qc.invalidateQueries({ queryKey: taskCountsKey(projectId) });
    },
  });
}
