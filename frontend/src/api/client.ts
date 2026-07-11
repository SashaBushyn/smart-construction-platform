import axios from "axios";
import { tokenStore } from "../auth/tokens";

// Єдиний axios-інстанс: усі запити йдуть через API Gateway.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080",
  headers: {
    "Content-Type": "application/json",
  },
});

// Прикріплюємо access-токен до кожного запиту, якщо він є.
apiClient.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Викликається при остаточному розлогіні (refresh не спрацював) - виставляється з AuthContext.
let onAuthFailure: (() => void) | null = null;
export function setOnAuthFailure(handler: () => void) {
  onAuthFailure = handler;
}

// На 401 одноразово пробуємо оновити access через refresh-токен і повторити запит.
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const isAuthEndpoint = original?.url?.includes("/api/auth/");

    if (status === 401 && !original?._retry && !isAuthEndpoint) {
      const refresh = tokenStore.getRefresh();
      if (refresh) {
        original._retry = true;
        try {
          // окремий axios-виклик без інтерцепторів, щоб не зациклитись
          const { data } = await axios.post(
            `${apiClient.defaults.baseURL}/api/auth/refresh`,
            { refreshToken: refresh },
            { headers: { "Content-Type": "application/json" } },
          );
          tokenStore.setAccess(data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return apiClient(original);
        } catch {
          tokenStore.clear();
          onAuthFailure?.();
        }
      } else {
        onAuthFailure?.();
      }
    }
    return Promise.reject(error);
  },
);
