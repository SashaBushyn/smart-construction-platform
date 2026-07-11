// Зберігання JWT у localStorage (stateless-підхід, узгоджений з бекендом).
const ACCESS_KEY = "scp.accessToken";
const REFRESH_KEY = "scp.refreshToken";

export const tokenStore = {
  getAccess: () => localStorage.getItem(ACCESS_KEY),
  getRefresh: () => localStorage.getItem(REFRESH_KEY),
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  setAccess(access: string) {
    localStorage.setItem(ACCESS_KEY, access);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export type AuthUser = {
  userId: number;
  email: string;
  fullName: string;
  role: string;
};

// Розбираємо payload access-токена, щоб дістати особу без зайвого виклику /me.
export function decodeUser(accessToken: string): AuthUser | null {
  try {
    const base64 = accessToken.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
          .join(""),
      ),
    );
    return {
      userId: Number(json.sub),
      email: json.email,
      fullName: json.fullName,
      role: json.role,
    };
  } catch {
    return null;
  }
}

export function isExpired(accessToken: string): boolean {
  try {
    const json = JSON.parse(atob(accessToken.split(".")[1]));
    return typeof json.exp === "number" && json.exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
