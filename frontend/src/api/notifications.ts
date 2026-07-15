import { apiClient } from "./client";

export type NotificationItem = {
  id: number;
  userId: number;
  type: string;
  payload: string | null;
  channel: string;
  status: string;
  createdAt: string;
  sentAt: string | null;
  readAt: string | null;
};

export async function listNotifications(): Promise<NotificationItem[]> {
  const { data } = await apiClient.get<NotificationItem[]>("/api/notifications");
  return data;
}

export async function markAllNotificationsRead(): Promise<void> {
  await apiClient.patch("/api/notifications/read-all");
}

export async function dismissNotification(notificationId: number): Promise<void> {
  await apiClient.delete(`/api/notifications/${notificationId}`);
}

export async function clearNotifications(): Promise<void> {
  await apiClient.delete("/api/notifications");
}
