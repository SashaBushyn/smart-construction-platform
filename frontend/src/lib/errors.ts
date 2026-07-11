import { AxiosError } from "axios";

// Дістає читабельне повідомлення з відповіді бекенду (наш формат {message,...})
// або повертає fallback.
export function getApiErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
    if (err.response?.status === 401) return fallback;
  }
  return fallback;
}
