import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getTimeSummary,
  getTodayTimeLogs,
  deleteTimeLog,
  logTime,
  updateTimeLog,
  type LogTimeInput,
} from "./timelogs";

const SUMMARY_KEY = ["time-summary"] as const;
const TODAY_LOGS_KEY = ["time-logs", "today"] as const;

export function useTimeSummary() {
  return useQuery({
    queryKey: SUMMARY_KEY,
    queryFn: getTimeSummary,
  });
}

export function useLogTime() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: LogTimeInput) => logTime(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SUMMARY_KEY });
      qc.invalidateQueries({ queryKey: TODAY_LOGS_KEY });
    },
  });
}

export function useTodayTimeLogs() {
  return useQuery({
    queryKey: TODAY_LOGS_KEY,
    queryFn: getTodayTimeLogs,
  });
}

export function useUpdateTimeLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, minutes }: { id: number; minutes: number }) => updateTimeLog(id, minutes),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SUMMARY_KEY });
      qc.invalidateQueries({ queryKey: TODAY_LOGS_KEY });
    },
  });
}

export function useDeleteTimeLog() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteTimeLog(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: SUMMARY_KEY });
      qc.invalidateQueries({ queryKey: TODAY_LOGS_KEY });
    },
  });
}
