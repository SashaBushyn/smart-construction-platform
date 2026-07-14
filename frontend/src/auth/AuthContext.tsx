import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { tokenStore, decodeUser, isExpired, type AuthUser } from "./tokens";
import {
  login as apiLogin,
  register as apiRegister,
  registerFromInvitation as apiRegisterFromInvitation,
} from "../api/auth";
import { setOnAuthFailure } from "../api/client";

type AuthContextValue = {
  user: AuthUser | null;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; fullName: string }) => Promise<void>;
  registerFromInvitation: (input: {
    email: string;
    password: string;
    fullName: string;
    invitationToken: string;
  }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function currentUserFromStore(): AuthUser | null {
  const token = tokenStore.getAccess();
  if (!token || isExpired(token)) return null;
  return decodeUser(token);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(currentUserFromStore);

  // Коли навіть refresh не врятував - чистимо стан (редірект робить ProtectedRoute).
  useEffect(() => {
    setOnAuthFailure(() => setUser(null));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      async login(email, password) {
        const res = await apiLogin(email, password);
        tokenStore.set(res.accessToken, res.refreshToken);
        setUser(decodeUser(res.accessToken));
      },
      async register(input) {
        await apiRegister(input);
        // після реєстрації одразу логінимо
        const res = await apiLogin(input.email, input.password);
        tokenStore.set(res.accessToken, res.refreshToken);
        setUser(decodeUser(res.accessToken));
      },
      async registerFromInvitation(input) {
        await apiRegisterFromInvitation(input);
        const res = await apiLogin(input.email, input.password);
        tokenStore.set(res.accessToken, res.refreshToken);
        setUser(decodeUser(res.accessToken));
      },
      logout() {
        tokenStore.clear();
        setUser(null);
      },
    }),
    [user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
