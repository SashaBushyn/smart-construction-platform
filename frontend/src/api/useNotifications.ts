import { useQuery } from "@tanstack/react-query";
import { listNotifications } from "./notifications";

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: ["notifications"],
    queryFn: listNotifications,
    enabled,
    // періодичний polling, щоб нові сповіщення з'являлись без ручного оновлення.
    // refetchIntervalInBackground - щоб дзвіночок оновлювався навіть коли вкладка
    // не в фокусі (інакше TanStack Query паузить інтервал на нефокусній вкладці).
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
}
