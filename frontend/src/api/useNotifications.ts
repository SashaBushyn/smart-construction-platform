import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  clearNotifications,
  dismissNotification,
  listNotifications,
  markAllNotificationsRead,
  type NotificationItem,
} from "./notifications";

const NOTIFICATIONS_KEY = ["notifications"] as const;

export function useNotifications(enabled: boolean) {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: listNotifications,
    enabled,
    // періодичний polling, щоб нові сповіщення з'являлись без ручного оновлення.
    // refetchIntervalInBackground - щоб дзвіночок оновлювався навіть коли вкладка
    // не в фокусі (інакше TanStack Query паузить інтервал на нефокусній вкладці).
    refetchInterval: 15_000,
    refetchIntervalInBackground: true,
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: NOTIFICATIONS_KEY });
      const previous = queryClient.getQueryData<NotificationItem[]>(NOTIFICATIONS_KEY);
      const readAt = new Date().toISOString();
      queryClient.setQueryData<NotificationItem[]>(NOTIFICATIONS_KEY, (current = []) =>
        current.map((notification) => ({ ...notification, readAt: notification.readAt ?? readAt })),
      );
      return { previous };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(NOTIFICATIONS_KEY, context?.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY }),
  });
}

export function useDismissNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: dismissNotification,
    onSuccess: (_data, notificationId) => {
      queryClient.setQueryData<NotificationItem[]>(NOTIFICATIONS_KEY, (current = []) =>
        current.filter((notification) => notification.id !== notificationId),
      );
    },
  });
}

export function useClearNotifications() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearNotifications,
    onSuccess: () => queryClient.setQueryData<NotificationItem[]>(NOTIFICATIONS_KEY, []),
  });
}
