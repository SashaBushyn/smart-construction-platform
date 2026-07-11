import { useAuth } from "../auth/AuthContext";

// Плейсхолдер захищеної сторінки; реальний дашборд проєктів - P6.3.
export function ProjectsPage() {
  const { user } = useAuth();
  return (
    <div className="page">
      <h1>Projects</h1>
      <p className="muted">
        Signed in as {user?.email} ({user?.role}). The projects dashboard is
        built in the next step.
      </p>
    </div>
  );
}
