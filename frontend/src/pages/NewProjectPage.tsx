import { useState, type FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useCreateProject } from "../api/useProjects";
import { PROJECT_STATUSES, type ProjectStatus } from "../api/projects";
import { getApiErrorMessage } from "../lib/errors";

const STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export function NewProjectPage() {
  const navigate = useNavigate();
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
      navigate("/projects");
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create project"));
    }
  }

  return (
    <div className="page">
      <nav className="breadcrumbs">
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <span>New project</span>
      </nav>

      <h1>New project</h1>

      <section className="card card-narrow">
        <form onSubmit={handleSubmit} className="form">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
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
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={createProject.isPending}>
              {createProject.isPending ? "Creating…" : "Create project"}
            </button>
            <Link to="/projects" className="button-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
