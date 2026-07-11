import axios from "axios";

// Єдиний axios-інстанс: усі запити йдуть через API Gateway.
// JWT-інтерцептор та auto-refresh додаються в P6.2.
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080",
  headers: {
    "Content-Type": "application/json",
  },
});
