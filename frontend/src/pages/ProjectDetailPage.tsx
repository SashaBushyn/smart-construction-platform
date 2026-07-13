import { useState, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { useProject, useChangeManager } from "../api/useProjects";
import { useManagerCandidates } from "../api/useUsers";
import { useAuth } from "../auth/AuthContext";
import { useStages, useCreateStage, useUpdateStage, useDeleteStage } from "../api/useStages";
import { PROJECT_STATUSES, type ProjectStatus } from "../api/projects";
import type { Stage } from "../api/stages";
import { STATUS_LABELS } from "../lib/statusLabels";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "../components/Modal";
import { TaskBoard } from "../components/TaskBoard";
import { DocumentsSection } from "../components/DocumentsSection";

export function ProjectDetailPage() {
  const { id } = useParams();
  const projectId = Number(id);

  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "HEAD_MANAGER";

  const projectQuery = useProject(projectId);
  const stagesQuery = useStages(projectId);
  const createStage = useCreateStage(projectId);
  const updateStage = useUpdateStage(projectId);
  const deleteStage = useDeleteStage(projectId);
  const managersQuery = useManagerCandidates(canManage);
  const changeManager = useChangeManager(projectId);

  const [selectedManager, setSelectedManager] = useState("");
  const [managerMsg, setManagerMsg] = useState<string | null>(null);

  // Модалка створення стейджа
  const [stageOpen, setStageOpen] = useState(false);
  const [stageName, setStageName] = useState("");
  const [stageOrder, setStageOrder] = useState("");
  const [stageStatus, setStageStatus] = useState<ProjectStatus>("PLANNED");
  const [stageStart, setStageStart] = useState("");
  const [stageEnd, setStageEnd] = useState("");
  const [stageError, setStageError] = useState<string | null>(null);

  const project = projectQuery.data;
  const stages = stagesQuery.data ?? [];

  function closeStageModal() {
    setStageOpen(false);
    setStageError(null);
  }

  async function handleAddStage(e: FormEvent) {
    e.preventDefault();
    setStageError(null);
    try {
      await createStage.mutateAsync({
        name: stageName,
        stageOrder: Number(stageOrder),
        status: stageStatus,
        plannedStartDate: stageStart || null,
        plannedEndDate: stageEnd || null,
      });
      setStageName("");
      setStageOrder("");
      setStageStatus("PLANNED");
      setStageStart("");
      setStageEnd("");
      setStageOpen(false);
    } catch (err) {
      setStageError(getApiErrorMessage(err, "Failed to add stage"));
    }
  }

  function handleStatusChange(stage: Stage, newStatus: ProjectStatus) {
    updateStage.mutate({
      stageId: stage.id,
      input: {
        name: stage.name,
        stageOrder: stage.stageOrder,
        status: newStatus,
        plannedStartDate: stage.plannedStartDate,
        plannedEndDate: stage.plannedEndDate,
        actualStartDate: stage.actualStartDate,
        actualEndDate: stage.actualEndDate,
      },
    });
  }

  async function handleChangeManager(e: FormEvent) {
    e.preventDefault();
    setManagerMsg(null);
    if (!project) return;
    const target = Number(selectedManager || project.managerUserId);
    if (target === project.managerUserId) {
      setManagerMsg("This user is already the manager.");
      return;
    }
    try {
      await changeManager.mutateAsync(target);
      setManagerMsg("Manager updated.");
    } catch (err) {
      setManagerMsg(getApiErrorMessage(err, "Failed to change manager"));
    }
  }

  // Ім'я менеджера з довідника кандидатів (доступний лише ADMIN/HEAD_MANAGER),
  // інакше показуємо власне ім'я (менеджер дивиться свій проєкт) або #id.
  const managerName =
    managersQuery.data?.find((m) => m.id === project?.managerUserId)?.fullName ??
    (user?.userId === project?.managerUserId ? user?.fullName : undefined) ??
    (project ? `#${project.managerUserId}` : "—");

  if (projectQuery.isLoading) {
    return <div className="page"><p className="muted">Loading project…</p></div>;
  }
  if (projectQuery.isError || !project) {
    return (
      <div className="page">
        <p className="form-error">Project not found.</p>
        <Link to="/projects">Back to projects</Link>
      </div>
    );
  }

  return (
    <div className="page">
      <nav className="breadcrumbs">
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <span>{project.name}</span>
      </nav>

      <div className="page-header">
        <h1>{project.name}</h1>
        <span className="badge">{STATUS_LABELS[project.status]}</span>
      </div>

      <section className="card">
        <dl className="detail-grid">
          <div><dt>Address</dt><dd>{project.address ?? "—"}</dd></div>
          <div><dt>Customer</dt><dd>{project.customerName ?? "—"}</dd></div>
          <div><dt>Manager</dt><dd>{managerName}</dd></div>
          <div><dt>Created</dt><dd>{new Date(project.createdAt).toLocaleDateString()}</dd></div>
        </dl>

        {canManage && (
          <form onSubmit={handleChangeManager} className="form form-inline" style={{ marginTop: "1rem" }}>
            <label>
              Manager
              <select
                value={selectedManager || String(project.managerUserId)}
                onChange={(e) => setSelectedManager(e.target.value)}
                className="inline-select"
              >
                {managersQuery.data?.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" disabled={changeManager.isPending}>
              {changeManager.isPending ? "Transferring…" : "Change manager"}
            </button>
            {managerMsg && <span className="muted" style={{ alignSelf: "center" }}>{managerMsg}</span>}
          </form>
        )}
      </section>

      <div className="page-header">
        <h2>Stages</h2>
        <button type="button" className="button-primary" onClick={() => setStageOpen(true)}>
          Add stage
        </button>
      </div>

      <Modal open={stageOpen} onClose={closeStageModal} title="Add stage">
        <form onSubmit={handleAddStage} className="form">
          <label>
            Name
            <input value={stageName} onChange={(e) => setStageName(e.target.value)} required autoFocus />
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
            <input type="date" value={stageStart} onChange={(e) => setStageStart(e.target.value)} />
          </label>
          <label>
            Planned end
            <input type="date" value={stageEnd} onChange={(e) => setStageEnd(e.target.value)} />
          </label>
          <label>
            Status
            <select value={stageStatus} onChange={(e) => setStageStatus(e.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          {stageError && <p className="form-error">{stageError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={createStage.isPending}>
              {createStage.isPending ? "Adding…" : "Add stage"}
            </button>
            <button type="button" className="button-secondary" onClick={closeStageModal}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {stagesQuery.isLoading && <p className="muted">Loading stages…</p>}
      {!stagesQuery.isLoading && stages.length === 0 && (
        <p className="muted">No stages yet. Add the first one.</p>
      )}
      {stages.length > 0 && (
        <table className="data-table">
          <thead>
            <tr>
              <th>Order</th>
              <th>Name</th>
              <th>Planned start</th>
              <th>Planned end</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {stages.map((s) => (
              <tr key={s.id}>
                <td>{s.stageOrder}</td>
                <td>{s.name}</td>
                <td>{s.plannedStartDate ?? "—"}</td>
                <td>{s.plannedEndDate ?? "—"}</td>
                <td>
                  <select
                    value={s.status}
                    onChange={(e) => handleStatusChange(s, e.target.value as ProjectStatus)}
                    className="inline-select"
                  >
                    {PROJECT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    className="link-button danger"
                    onClick={() => deleteStage.mutate(s.id)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <h2 style={{ marginTop: "2rem" }}>Task board</h2>
      <TaskBoard projectId={projectId} />

      <h2 style={{ marginTop: "2rem" }}>Documents</h2>
      <DocumentsSection projectId={projectId} />
    </div>
  );
}
