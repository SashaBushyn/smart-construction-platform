import { useState, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { useProject, useChangeManager, useUpdateProject } from "../api/useProjects";
import { useManagerCandidates } from "../api/useUsers";
import { useAuth } from "../auth/AuthContext";
import { useStages, useCreateStage, useUpdateStage, useDeleteStage } from "../api/useStages";
import { PROJECT_STATUSES, type ProjectStatus } from "../api/projects";
import type { Stage, StageFilter } from "../api/stages";
import { STATUS_LABELS } from "../lib/statusLabels";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "../components/Modal";
import { StageTiles } from "../components/StageTiles";
import { TaskBoard } from "../components/TaskBoard";
import { ProjectOverview } from "../components/ProjectOverview";
import { MembersSection } from "../components/MembersSection";
import { DocumentsSection } from "../components/DocumentsSection";
import { AiAssistant } from "../components/AiAssistant";
import { ProjectContactsSection } from "../components/ProjectContactsSection";

export function ProjectDetailPage() {
  const { id } = useParams();
  const projectId = Number(id);

  const { user } = useAuth();
  const canManage = user?.role === "ADMIN" || user?.role === "HEAD_MANAGER";
  const canEdit = canManage || user?.role === "MANAGER";

  const projectQuery = useProject(projectId);
  const stagesQuery = useStages(projectId);
  const createStage = useCreateStage(projectId);
  const updateStage = useUpdateStage(projectId);
  const deleteStage = useDeleteStage(projectId);
  const managersQuery = useManagerCandidates(canManage);
  const changeManager = useChangeManager(projectId);
  const updateProject = useUpdateProject(projectId);

  const [selectedManager, setSelectedManager] = useState("");
  const [managerMsg, setManagerMsg] = useState<string | null>(null);

  // Модалка ШІ-асистента (диктування/фото → чернетки задач)
  const [aiOpen, setAiOpen] = useState(false);

  // Модалка налаштувань проєкту
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [pName, setPName] = useState("");
  const [pAddress, setPAddress] = useState("");
  const [pCustomer, setPCustomer] = useState("");
  const [pStatus, setPStatus] = useState<ProjectStatus>("PLANNED");
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);

  // Фільтр дошки задач за стейджем (плитки): усі / без стейджа / конкретний стейдж.
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");

  // Модалка створення/редагування стейджа (editingStage=null → створення)
  const [stageOpen, setStageOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<Stage | null>(null);
  const [stageName, setStageName] = useState("");
  const [stageStatus, setStageStatus] = useState<ProjectStatus>("PLANNED");
  const [stageStart, setStageStart] = useState("");
  const [stageEnd, setStageEnd] = useState("");
  const [stageError, setStageError] = useState<string | null>(null);

  const project = projectQuery.data;
  const stages = stagesQuery.data ?? [];

  function openCreateStage() {
    setEditingStage(null);
    setStageName("");
    setStageStatus("PLANNED");
    setStageStart("");
    setStageEnd("");
    setStageError(null);
    setStageOpen(true);
  }

  function openEditStage(stage: Stage) {
    setEditingStage(stage);
    setStageName(stage.name);
    setStageStatus(stage.status);
    setStageStart(stage.plannedStartDate ?? "");
    setStageEnd(stage.plannedEndDate ?? "");
    setStageError(null);
    setStageOpen(true);
  }

  function closeStageModal() {
    setStageOpen(false);
    setStageError(null);
  }

  async function handleStageSubmit(e: FormEvent) {
    e.preventDefault();
    setStageError(null);
    if (stageStart && stageEnd && stageStart > stageEnd) {
      setStageError("Planned start date cannot be later than planned end date");
      return;
    }
    const input = {
      name: stageName,
      status: stageStatus,
      plannedStartDate: stageStart || null,
      plannedEndDate: stageEnd || null,
    };
    try {
      if (editingStage) {
        // Зберігаємо наявні фактичні дати, редагуємо лише планові поля
        await updateStage.mutateAsync({
          stageId: editingStage.id,
          input: {
            ...input,
            actualStartDate: editingStage.actualStartDate,
            actualEndDate: editingStage.actualEndDate,
          },
        });
      } else {
        await createStage.mutateAsync(input);
      }
      setStageOpen(false);
    } catch (err) {
      setStageError(getApiErrorMessage(err, "Failed to save stage"));
    }
  }

  function openSettings() {
    if (!project) return;
    setPName(project.name);
    setPAddress(project.address ?? "");
    setPCustomer(project.customerName ?? "");
    setPStatus(project.status);
    setSettingsError(null);
    setSettingsMsg(null);
    setManagerMsg(null);
    setSettingsOpen(true);
  }

  async function handleUpdateProject(e: FormEvent) {
    e.preventDefault();
    setSettingsError(null);
    setSettingsMsg(null);
    try {
      await updateProject.mutateAsync({
        name: pName,
        address: pAddress || undefined,
        customerName: pCustomer || undefined,
        status: pStatus,
      });
      setSettingsMsg("Project updated.");
    } catch (err) {
      setSettingsError(getApiErrorMessage(err, "Failed to update project"));
    }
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

  // Керувати учасниками можуть ADMIN/HEAD_MANAGER або MANAGER-власник проєкту.
  const canManageMembers =
    canManage || (user?.role === "MANAGER" && project.managerUserId === user?.userId);

  return (
    <div className="page">
      <nav className="breadcrumbs">
        <Link to="/projects">Projects</Link>
        <span>/</span>
        <span>{project.name}</span>
      </nav>

      <div className="page-header">
        <div className="project-title">
          <h1>{project.name}</h1>
          <span className="badge">{STATUS_LABELS[project.status]}</span>
        </div>
        {canEdit && (
          <div className="header-actions">
            <button type="button" onClick={() => setAiOpen(true)}>
              ✨ AI assistant
            </button>
            <button type="button" className="button-secondary" onClick={openSettings}>
              ⚙ Project settings
            </button>
          </div>
        )}
      </div>

      {canEdit && (
        <AiAssistant
          projectId={projectId}
          stages={stages}
          open={aiOpen}
          onClose={() => setAiOpen(false)}
        />
      )}

      <section className="card">
        <div className="info-row">
          <div className="info-item">
            <span className="info-icon">👥</span>
            <div>
              <div className="info-label">Customer</div>
              <div className="info-value">{project.customerName ?? "—"}</div>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">📍</span>
            <div>
              <div className="info-label">Address</div>
              <div className="info-value">{project.address ?? "—"}</div>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">👤</span>
            <div>
              <div className="info-label">Manager</div>
              <div className="info-value">{managerName}</div>
            </div>
          </div>
          <div className="info-item">
            <span className="info-icon">📅</span>
            <div>
              <div className="info-label">Created</div>
              <div className="info-value">{new Date(project.createdAt).toLocaleDateString()}</div>
            </div>
          </div>
        </div>
      </section>

      <Modal open={settingsOpen} onClose={() => setSettingsOpen(false)} title="Project settings">
        <form onSubmit={handleUpdateProject} className="form">
          <label>
            Name
            <input value={pName} onChange={(e) => setPName(e.target.value)} required autoFocus />
          </label>
          <label>
            Address
            <input value={pAddress} onChange={(e) => setPAddress(e.target.value)} />
          </label>
          <label>
            Customer
            <input value={pCustomer} onChange={(e) => setPCustomer(e.target.value)} />
          </label>
          <label>
            Status
            <select value={pStatus} onChange={(e) => setPStatus(e.target.value as ProjectStatus)}>
              {PROJECT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          {settingsError && <p className="form-error">{settingsError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={updateProject.isPending}>
              {updateProject.isPending ? "Saving…" : "Save changes"}
            </button>
            {settingsMsg && <span className="muted" style={{ alignSelf: "center" }}>{settingsMsg}</span>}
          </div>
        </form>

        {canManage && (
          <>
            <hr className="modal-divider" />
            <h3 className="settings-subhead">Manager</h3>
            <form onSubmit={handleChangeManager} className="form form-inline">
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
          </>
        )}
      </Modal>

      <h2>Stages</h2>

      <Modal open={stageOpen} onClose={closeStageModal} title={editingStage ? "Edit stage" : "Add stage"}>
        <form onSubmit={handleStageSubmit} className="form">
          <label>
            Name
            <input value={stageName} onChange={(e) => setStageName(e.target.value)} required autoFocus />
          </label>
          <label>
            Planned start
            <input
              type="date"
              value={stageStart}
              max={stageEnd || undefined}
              onChange={(e) => setStageStart(e.target.value)}
            />
          </label>
          <label>
            Planned end
            <input
              type="date"
              value={stageEnd}
              min={stageStart || undefined}
              onChange={(e) => setStageEnd(e.target.value)}
            />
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
            <button type="submit" disabled={createStage.isPending || updateStage.isPending}>
              {editingStage
                ? updateStage.isPending
                  ? "Saving…"
                  : "Save changes"
                : createStage.isPending
                  ? "Adding…"
                  : "Add stage"}
            </button>
            <button type="button" className="button-secondary" onClick={closeStageModal}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      {stagesQuery.isLoading && <p className="muted">Loading stages…</p>}
      {!stagesQuery.isLoading && (
        <StageTiles
          projectId={projectId}
          stages={stages}
          selected={stageFilter}
          canManage={canEdit}
          onSelect={setStageFilter}
          onAddStage={openCreateStage}
          onEditStage={openEditStage}
          onDeleteStage={(stageId) => deleteStage.mutate(stageId)}
        />
      )}

      <h2 style={{ marginTop: "2rem" }}>Task board</h2>
      <div className="board-layout">
        <TaskBoard
          projectId={projectId}
          stages={stages}
          stageFilter={stageFilter}
          canUploadPhotos={canEdit || user?.role === "WORKER"}
          canManage={canEdit}
        />
        <ProjectOverview projectId={projectId} />
      </div>

      <h2 style={{ marginTop: "2rem" }}>Project workers</h2>
      <MembersSection projectId={projectId} canManage={canManageMembers} />

      {canManageMembers && <ProjectContactsSection projectId={projectId} />}

      <h2 style={{ marginTop: "2rem" }}>Documents</h2>
      <DocumentsSection projectId={projectId} />
    </div>
  );
}
