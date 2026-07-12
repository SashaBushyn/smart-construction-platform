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
};

export async function listNotifications(): Promise<NotificationItem[]> {
  const { data } = await apiClient.get<NotificationItem[]>("/api/notifications");
  return data;
}
