import { apiClient } from "./client";

export type TimeSummary = {
  todayMinutes: number;
  weekMinutes: number;
  monthMinutes: number;
};

export type LogTimeInput = {
  projectId: number;
  taskId?: number | null;
  minutes: number;
  workDate?: string;
  note: string;
};

export type TimeLog = {
  id: number;
  userId: number;
  projectId: number;
  taskId: number | null;
  minutes: number;
  workDate: string;
  note: string | null;
  createdAt: string;
};

export async function getTimeSummary(): Promise<TimeSummary> {
  const { data } = await apiClient.get<TimeSummary>("/api/time-logs/my/summary");
  return data;
}

export async function logTime(input: LogTimeInput): Promise<TimeLog> {
  const { data } = await apiClient.post<TimeLog>("/api/time-logs", input);
  return data;
}

export async function getTodayTimeLogs(): Promise<TimeLog[]> {
  const { data } = await apiClient.get<TimeLog[]>("/api/time-logs/my/today");
  return data;
}

export async function updateTimeLog(id: number, minutes: number): Promise<TimeLog> {
  const { data } = await apiClient.patch<TimeLog>(`/api/time-logs/${id}`, { minutes });
  return data;
}

export async function deleteTimeLog(id: number): Promise<void> {
  await apiClient.delete(`/api/time-logs/${id}`);
}
