import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

export function HomePage() {
  const { user } = useAuth();

  // Залогінений користувач з кореня одразу потрапляє на дашборд метрик.
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="page">
      <h1>Construction Project Management Platform</h1>
      <p className="muted">
        Sign in to manage construction projects, stages, tasks, documents and
        notifications.
      </p>
      <div className="form-actions">
        <Link to="/login" className="button-primary">
          Sign in
        </Link>
        <Link to="/register" className="button-secondary">
          Create account
        </Link>
      </div>
    </div>
  );
}
