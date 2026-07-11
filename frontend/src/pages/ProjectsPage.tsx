import { useState, type FormEvent } from "react";
import { useProjects, useCreateProject } from "../api/useProjects";
import { PROJECT_STATUSES, type ProjectStatus } from "../api/projects";
import { getApiErrorMessage } from "../lib/errors";

const STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function ProjectsPage() {
  const { data, isLoading, isError } = useProjects();
  const createProject = useCreateProject();

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNED");
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    try {
      await createProject.mutateAsync({
        name,
        address: address || undefined,
        customerName: customerName || undefined,
        status,
      });
      setName("");
      setAddress("");
      setCustomerName("");
      setStatus("PLANNED");
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create project"));
    }
  }

  const projects = data?.content ?? [];

  return (
    <div className="page">
      <h1>Projects</h1>

      <section className="card">
        <h2>New project</h2>
        <form onSubmit={handleSubmit} className="form form-inline">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required />
          </label>
          <label>
            Address
            <input value={address} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label>
            Customer
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
          </label>
          <label>
            Status
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={createProject.isPending}>
            {createProject.isPending ? "Creating…" : "Create"}
          </button>
        </form>
        {formError && <p className="form-error">{formError}</p>}
      </section>

      <section>
        {isLoading && <p className="muted">Loading projects…</p>}
        {isError && <p className="form-error">Failed to load projects.</p>}
        {!isLoading && !isError && projects.length === 0 && (
          <p className="muted">No projects yet. Create the first one above.</p>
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
      </section>
    </div>
  );
}
