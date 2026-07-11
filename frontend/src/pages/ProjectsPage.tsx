import { Link } from "react-router-dom";
import { useProjects } from "../api/useProjects";
import type { ProjectStatus } from "../api/projects";

const STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function ProjectsPage() {
  const { data, isLoading, isError } = useProjects();
  const projects = data?.content ?? [];

  return (
    <div className="page">
      <div className="page-header">
        <h1>Projects</h1>
        <Link to="/projects/new" className="button-primary">
          New project
        </Link>
      </div>

      {isLoading && <p className="muted">Loading projects…</p>}
      {isError && <p className="form-error">Failed to load projects.</p>}
      {!isLoading && !isError && projects.length === 0 && (
        <p className="muted">No projects yet. Create your first one.</p>
      )}
      {projects.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>Address</th>
              <th>Customer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td>
                <td>{p.name}</td>
                <td>{p.address ?? "—"}</td>
                <td>{p.customerName ?? "—"}</td>
                <td>
                  <span className="badge">{STATUS_LABELS[p.status]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
