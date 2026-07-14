import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getTimeSummary, logTime, type LogTimeInput } from "./timelogs";

const SUMMARY_KEY = ["time-summary"] as const;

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
    onSuccess: () => qc.invalidateQueries({ queryKey: SUMMARY_KEY }),
  });
}
