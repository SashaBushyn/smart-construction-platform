import { useState, type FormEvent } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useProject } from "../api/useProjects";
import { useCreateStage } from "../api/useStages";
import { PROJECT_STATUSES, type ProjectStatus } from "../api/projects";
import { STATUS_LABELS } from "../lib/statusLabels";
import { getApiErrorMessage } from "../lib/errors";

export function NewStagePage() {
  const { id } = useParams();
  const projectId = Number(id);
  const navigate = useNavigate();

  const projectQuery = useProject(projectId);
  const createStage = useCreateStage(projectId);

  const [name, setName] = useState("");
  const [stageOrder, setStageOrder] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("PLANNED");
  const [plannedStartDate, setPlannedStartDate] = useState("");
  const [plannedEndDate, setPlannedEndDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const projectPath = `/projects/${projectId}`;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    try {
      await createStage.mutateAsync({
        name,
        stageOrder: Number(stageOrder),
        status,
        plannedStartDate: plannedStartDate || null,
        plannedEndDate: plannedEndDate || null,
      });
      // після створення повертаємось на деталі проєкту
      navigate(projectPath);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to add stage"));
    }
  }

  return (
    <div className="page">
      <nav className="breadcrumbs">
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <Link to={projectPath}>{projectQuery.data?.name ?? "Project"}</Link>
        <span>/</span>
        <span>New stage</span>
      </nav>

      <h1>New stage</h1>

      <section className="card card-narrow">
        <form onSubmit={handleSubmit} className="form">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus />
          </label>
          <label>
            Order
            <input
              type="number"
              value={stageOrder}
              onChange={(e) => setStageOrder(e.target.value)}
              required
            />
          </label>
          <label>
            Planned start
            <input type="date" value={plannedStartDate} onChange={(e) => setPlannedStartDate(e.target.value)} />
          </label>
          <label>
            Planned end
            <input type="date" value={plannedEndDate} onChange={(e) => setPlannedEndDate(e.target.value)} />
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
            <button type="submit" disabled={createStage.isPending}>
              {createStage.isPending ? "Adding…" : "Add stage"}
            </button>
            <Link to={projectPath} className="button-secondary">
              Cancel
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
