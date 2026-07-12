import { Navigate, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../auth/AuthContext";
import type { Role } from "../api/auth";

export function ProtectedRoute({
  children,
  roles,
}: {
  children: ReactNode;
  // якщо задано - доступ лише для цих ролей; інакше - будь-який автентифікований
  roles?: Role[];
}) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // запам'ятовуємо, куди хотіли, щоб повернути після логіну
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  if (roles && !roles.includes(user.role as Role)) {
    return <Navigate to="/projects" replace />;
  }
  return <>{children}</>;
}
