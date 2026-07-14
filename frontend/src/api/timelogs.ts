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
  note?: string;
};

export async function getTimeSummary(): Promise<TimeSummary> {
  const { data } = await apiClient.get<TimeSummary>("/api/time-logs/my/summary");
  return data;
}

export async function logTime(input: LogTimeInput): Promise<void> {
  await apiClient.post("/api/time-logs", input);
}
