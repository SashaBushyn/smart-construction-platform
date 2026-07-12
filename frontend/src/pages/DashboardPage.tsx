import { Link } from "react-router-dom";
import { useProjectMetrics } from "../api/useProjects";
import { useAuth } from "../auth/AuthContext";
import { PROJECT_STATUSES } from "../api/projects";
import { STATUS_LABELS } from "../lib/statusLabels";

export function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useProjectMetrics();

  // WORKER/CUSTOMER поки не мають видимих проєктів (members/customer-лінк - пізніші таски).
  const scopeNote =
    user?.role === "MANAGER"
      ? "Projects you manage"
      : user?.role === "ADMIN" || user?.role === "HEAD_MANAGER"
        ? "All projects"
        : "You have no projects assigned yet";

  return (
    <div className="page">
      <div className="page-header">
        <h1>Dashboard</h1>
        <Link to="/projects" className="button-primary">
          View projects
        </Link>
      </div>
      <p className="muted">{scopeNote}</p>

      {isLoading && <p className="muted">Loading metrics…</p>}
      {isError && <p className="form-error">Failed to load metrics.</p>}

      {data && (
        <>
          <div className="metrics-grid">
            <div className="stat-tile stat-total">
              <div className="stat-value">{data.total}</div>
              <div className="stat-label">Total projects</div>
            </div>
          </div>

          <h2>By status</h2>
          <div className="metrics-grid">
            {PROJECT_STATUSES.map((status) => (
              <div key={status} className="stat-tile">
                <div className="stat-value">{data.byStatus[status] ?? 0}</div>
                <div className="stat-label">{STATUS_LABELS[status]}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
