import { useState, type FormEvent, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  useProjectTasks,
  useCreateTask,
  useUpdateTaskStatus,
} from "../api/useTasks";
import {
  TASK_PRIORITIES,
  type Task,
  type TaskStatus,
  type TaskPriority,
} from "../api/tasks";
import type { Stage, StageFilter } from "../api/stages";
import { useWorkerUsers } from "../api/useUsers";
import { useProjectMembers } from "../api/useMembers";
import { useProjectDocuments } from "../api/useDocuments";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "./Modal";
import { TaskPhotos } from "./TaskPhotos";
import { TaskEditorModal } from "./TaskEditorModal";
import { useAuth } from "../auth/AuthContext";

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "TODO", label: "To do" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "DONE", label: "Done" },
  { status: "CANCELED", label: "Canceled" },
];

// Парсимо Y-M-D як локальну дату, щоб не було зсуву на день
function formatDue(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Дозволені переходи (дзеркалять стейт-машину task-service):
// Managers can cancel active tasks and restore canceled tasks to TODO. DONE is terminal.
const NEXT_MOVES: Record<TaskStatus, { to: TaskStatus; label: string }[]> = {
  TODO: [
    { to: "IN_PROGRESS", label: "Start" },
    { to: "CANCELED", label: "Cancel" },
  ],
  IN_PROGRESS: [
    { to: "TODO", label: "To do" },
    { to: "DONE", label: "Complete" },
    { to: "CANCELED", label: "Cancel" },
  ],
  DONE: [],
  CANCELED: [{ to: "TODO", label: "Restore" }],
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

function ManagerTaskCard({
  task,
  stageLabel,
  assigneeLabel,
  photos,
  statusPending,
  onMove,
  onEdit,
  onPhotos,
}: {
  task: Task;
  stageLabel: string;
  assigneeLabel: string;
  photos: number;
  statusPending: boolean;
  onMove: (status: TaskStatus) => void;
  onEdit: () => void;
  onPhotos: () => void;
}) {
  const dragDisabled = statusPending || NEXT_MOVES[task.status].length === 0;
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `task-${task.id}`,
    data: { taskId: task.id, status: task.status },
    disabled: dragDisabled,
  });
  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`manager-task-card${isDragging ? " is-dragging" : ""}`}
    >
      <header className="manager-task-card-header">
        <div
          className={`manager-task-heading${dragDisabled ? " is-drag-disabled" : ""}`}
          title={dragDisabled ? "This task cannot be moved" : "Drag task to another status"}
          aria-label={`Move ${task.title}`}
          {...attributes}
          {...listeners}
        >
          <span className="manager-task-id">Task #{task.id}</span>
          <h3>{task.title}</h3>
        </div>
        <div className="manager-task-card-tools">
          <span className={`priority priority-${task.priority.toLowerCase()}`}>
            {PRIORITY_LABELS[task.priority]}
          </span>
          <button
            type="button"
            className="manager-task-menu-button"
            onClick={onEdit}
            aria-label={`Edit ${task.title}`}
            title="Edit task"
          >
            ⋯
          </button>
        </div>
      </header>

      <p className={`manager-task-description${task.description ? "" : " is-empty"}`}>
        {task.description || "No description"}
      </p>

      <dl className="manager-task-details">
        <div>
          <dt>Stage</dt>
          <dd>{stageLabel}</dd>
        </div>
        <div>
          <dt>Due date</dt>
          <dd>{task.dueDate ? formatDue(task.dueDate) : "Not set"}</dd>
        </div>
        <div className="manager-task-assignee-summary">
          <dt>Assignee</dt>
          <dd>{assigneeLabel}</dd>
        </div>
      </dl>

      <div className="manager-task-actions">
        {NEXT_MOVES[task.status].length > 0 && (
          <div className="manager-task-status-actions">
            {NEXT_MOVES[task.status].map((move) => (
              <button
                key={move.to}
                type="button"
                className={`manager-task-action ${
                  move.to === "DONE"
                    ? "manager-task-action-success"
                    : move.to === "CANCELED"
                      ? "manager-task-action-danger"
                      : move.to === "IN_PROGRESS"
                        ? "manager-task-action-primary"
                        : "manager-task-action-secondary"
                }${
                  task.status === "IN_PROGRESS" && move.to === "CANCELED"
                    ? " manager-task-action-wide"
                    : ""
                }`}
                onClick={() => onMove(move.to)}
                disabled={statusPending}
              >
                {move.label}
              </button>
            ))}
          </div>
        )}
        <div className="manager-task-secondary-actions">
          <button
            type="button"
            className="manager-task-action manager-task-action-secondary"
            onClick={onPhotos}
          >
            Photos{photos > 0 ? ` (${photos})` : ""}
          </button>
        </div>
      </div>
    </article>
  );
}

function ManagerBoardColumn({
  status,
  label,
  count,
  activeStatus,
  children,
}: {
  status: TaskStatus;
  label: string;
  count: number;
  activeStatus: TaskStatus | null;
  children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `status-${status}`, data: { status } });
  const isSource = activeStatus === status;
  const canDrop =
    activeStatus != null && NEXT_MOVES[activeStatus].some((move) => move.to === status);
  const dragClass = activeStatus
    ? isSource
      ? " is-drop-source"
      : isOver
      ? canDrop
        ? " is-drop-over"
        : " is-drop-blocked"
      : canDrop
        ? " is-drop-available"
        : ""
    : "";

  return (
    <div
      ref={setNodeRef}
      className={`board-column board-column-${status.toLowerCase()}${dragClass}`}
    >
      <div className="board-column-header">
        {label} <span className="board-count">{count}</span>
      </div>
      {children}
      {count === 0 && <p className="muted board-empty">—</p>}
    </div>
  );
}

export function TaskBoard({
  projectId,
  stages,
  stageFilter,
  canUploadPhotos,
  canManage,
}: {
  projectId: number;
  stages: Stage[];
  stageFilter: StageFilter;
  canUploadPhotos: boolean;
  canManage: boolean;
}) {
  const { user } = useAuth();
  const tasksQuery = useProjectTasks(projectId);
  const membersQuery = useProjectMembers(projectId);
  const memberUserIds = (membersQuery.data ?? []).map((member) => member.userId);
  const usersQuery = useWorkerUsers(memberUserIds);
  const docsQuery = useProjectDocuments(projectId);
  const createTask = useCreateTask(projectId);
  const updateStatus = useUpdateTaskStatus(projectId);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  const users = usersQuery.data ?? [];
  const userName = (id: number | null) =>
    id == null ? null : (users.find((u) => u.id === id)?.fullName ?? `#${id}`);

  // Кількість фото (зображень) на задачу - з документів проєкту
  const docs = docsQuery.data ?? [];
  const photoCount = (taskId: number) =>
    docs.filter((d) => d.taskId === taskId && d.mimeType?.startsWith("image/")).length;

  const [photosTaskId, setPhotosTaskId] = useState<number | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [assignee, setAssignee] = useState("");
  const [taskStage, setTaskStage] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [assignToMe, setAssignToMe] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<number | null>(null);

  // Фільтри дошки
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"ALL" | TaskPriority>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | TaskStatus>("ALL");
  const [assigneeFilter, setAssigneeFilter] = useState<"ALL" | "NONE" | string>("ALL");

  const allTasks = tasksQuery.data ?? [];
  const photosTask = allTasks.find((t) => t.id === photosTaskId) ?? null;
  // Фільтр за обраною плиткою стейджа
  const stageTasks =
    stageFilter === "all"
      ? allTasks
      : stageFilter === "none"
        ? allTasks.filter((t) => t.stageId == null)
        : allTasks.filter((t) => t.stageId === stageFilter);

  // Додаткові фільтри: пошук за назвою, пріоритет, статус, виконавець
  const q = search.trim().toLowerCase();
  const tasks = stageTasks.filter(
    (t) =>
      (q === "" || t.title.toLowerCase().includes(q)) &&
      (priorityFilter === "ALL" || t.priority === priorityFilter) &&
      (statusFilter === "ALL" || t.status === statusFilter) &&
      (assigneeFilter === "ALL" ||
        (assigneeFilter === "NONE"
          ? t.assigneeUserId == null
          : t.assigneeUserId === Number(assigneeFilter))),
  );

  // Виконавці, присутні в задачах проєкту (для опцій фільтра)
  const assigneeIds = [...new Set(allTasks.map((t) => t.assigneeUserId).filter((v): v is number => v != null))];

  const filtersActive =
    q !== "" || priorityFilter !== "ALL" || statusFilter !== "ALL" || assigneeFilter !== "ALL";

  function clearFilters() {
    setSearch("");
    setPriorityFilter("ALL");
    setStatusFilter("ALL");
    setAssigneeFilter("ALL");
  }

  const stageName = (id: number | null) =>
    id == null ? null : (stages.find((s) => s.id === id)?.name ?? null);

  function openModal() {
    // Якщо дошка відфільтрована за конкретним стейджем - підставляємо його в форму.
    setTaskStage(typeof stageFilter === "number" ? String(stageFilter) : "");
    setFormError(null);
    setOpen(true);
  }

  function closeModal() {
    setOpen(false);
    setFormError(null);
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setFormError(null);
    try {
      await createTask.mutateAsync({
        projectId,
        stageId: taskStage ? Number(taskStage) : null,
        title,
        description,
        priority,
        assigneeUserId: canManage
          ? assignee
            ? Number(assignee)
            : null
          : assignToMe
            ? user?.userId
            : null,
        dueDate: dueDate || null,
      });
      setTitle("");
      setDescription("");
      setPriority("MEDIUM");
      setAssignee("");
      setTaskStage("");
      setDueDate("");
      setAssignToMe(false);
      setOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create task"));
    }
  }

  function changeTaskStatus(task: Task, status: TaskStatus) {
    setBoardError(null);
    updateStatus.mutate(
      { taskId: task.id, status },
      { onError: (error) => setBoardError(getApiErrorMessage(error, "Failed to move task")) },
    );
  }

  function handleDragStart(event: DragStartEvent) {
    const taskId = Number(String(event.active.id).replace("task-", ""));
    setBoardError(null);
    setActiveTaskId(Number.isFinite(taskId) ? taskId : null);
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveTaskId(null);
    if (!event.over) return;

    const taskId = Number(String(event.active.id).replace("task-", ""));
    const targetStatus = COLUMNS.find(
      (column) => `status-${column.status}` === String(event.over?.id),
    )?.status;
    const task = allTasks.find((candidate) => candidate.id === taskId);
    if (!task || !targetStatus || task.status === targetStatus) return;

    if (!NEXT_MOVES[task.status].some((move) => move.to === targetStatus)) {
      setBoardError(`Task cannot move from ${task.status.replace("_", " ")} to ${targetStatus.replace("_", " ")}`);
      return;
    }
    changeTaskStatus(task, targetStatus);
  }

  const activeTask = allTasks.find((task) => task.id === activeTaskId) ?? null;

  return (
    <div className="task-board">
      <div className="page-header">
        <span className="muted">
          Showing:{" "}
          {stageFilter === "all"
            ? "All tasks"
            : stageFilter === "none"
              ? "General (no stage)"
              : (stages.find((s) => s.id === stageFilter)?.name ?? "Stage")}
        </span>
        <button type="button" className="button-primary" onClick={openModal}>
          Add task
        </button>
      </div>

      <Modal open={open} onClose={closeModal} title="Add task">
        <form onSubmit={handleCreate} className="form">
          <label>
            Title
            <input value={title} onChange={(e) => setTitle(e.target.value)} required autoFocus />
          </label>
          <label>
            Description
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </label>
          <label>
            Stage
            <select value={taskStage} onChange={(e) => setTaskStage(e.target.value)}>
              <option value="">No stage</option>
              {stages.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
              {TASK_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </label>
          {canManage ? (
            <label>
              Assignee
              <select value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                <option value="">Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={assignToMe}
                onChange={(e) => setAssignToMe(e.target.checked)}
              />
              Assign to me
            </label>
          )}
          <label>
            Due date
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          {formError && <p className="form-error">{formError}</p>}
          <div className="form-actions">
            <button type="submit" disabled={createTask.isPending}>
              {createTask.isPending ? "Adding…" : "Add task"}
            </button>
            <button type="button" className="button-secondary" onClick={closeModal}>
              Cancel
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={photosTask != null}
        onClose={() => setPhotosTaskId(null)}
        title={photosTask ? `Photos · ${photosTask.title}` : "Photos"}
      >
        {photosTask && (
          <TaskPhotos taskId={photosTask.id} projectId={projectId} canUpload={canUploadPhotos} />
        )}
      </Modal>

      <TaskEditorModal
        task={editingTask}
        projectId={projectId}
        stages={stages}
        assignees={users}
        canAssign={canManage}
        onClose={() => setEditingTask(null)}
      />

      <div className="board-toolbar">
        <input
          className="board-search"
          placeholder="Search tasks…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          className="inline-select"
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as "ALL" | TaskPriority)}
        >
          <option value="ALL">All priorities</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          className="inline-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as "ALL" | TaskStatus)}
        >
          <option value="ALL">All statuses</option>
          {COLUMNS.map((c) => (
            <option key={c.status} value={c.status}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          className="inline-select"
          value={assigneeFilter}
          onChange={(e) => setAssigneeFilter(e.target.value)}
        >
          <option value="ALL">All assignees</option>
          <option value="NONE">Unassigned</option>
          {assigneeIds.map((id) => (
            <option key={id} value={id}>
              {userName(id)}
            </option>
          ))}
        </select>
        {filtersActive && (
          <button type="button" className="link-button" onClick={clearFilters}>
            Clear filters
          </button>
        )}
      </div>

      {tasksQuery.isLoading && <p className="muted">Loading tasks…</p>}
      {boardError && <p className="form-error board-error" role="alert">{boardError}</p>}

      {canManage ? (
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={handleDragStart}
          onDragCancel={() => setActiveTaskId(null)}
          onDragEnd={handleDragEnd}
        >
          <div className="board">
            {COLUMNS.map((column) => {
              const columnTasks = tasks.filter((task) => task.status === column.status);
              return (
                <ManagerBoardColumn
                  key={column.status}
                  status={column.status}
                  label={column.label}
                  count={columnTasks.length}
                  activeStatus={activeTask?.status ?? null}
                >
                  {columnTasks.map((task) => (
                    <ManagerTaskCard
                      key={task.id}
                      task={task}
                      stageLabel={stageName(task.stageId) || "No stage"}
                      assigneeLabel={
                        task.assigneeUserId ? userName(task.assigneeUserId) || "Unassigned" : "Unassigned"
                      }
                      photos={photoCount(task.id)}
                      statusPending={updateStatus.isPending}
                      onMove={(status) => changeTaskStatus(task, status)}
                      onEdit={() => setEditingTask(task)}
                      onPhotos={() => setPhotosTaskId(task.id)}
                    />
                  ))}
                </ManagerBoardColumn>
              );
            })}
          </div>
          <DragOverlay>
            {activeTask && (
              <div className="manager-task-drag-preview">
                <span>Task #{activeTask.id}</span>
                <strong>{activeTask.title}</strong>
              </div>
            )}
          </DragOverlay>
        </DndContext>
      ) : (
        <div className="board">
          {COLUMNS.map((column) => {
            const columnTasks = tasks.filter((task) => task.status === column.status);
            return (
              <div
                key={column.status}
                className={`board-column board-column-${column.status.toLowerCase()}`}
              >
                <div className="board-column-header">
                  {column.label} <span className="board-count">{columnTasks.length}</span>
                </div>
                {columnTasks.map((task) => (
                  <div key={task.id} className="task-card">
                    <div className="task-card-title">{task.title}</div>
                    <div className="task-card-meta">
                      <span className={`priority priority-${task.priority.toLowerCase()}`}>
                        {task.priority}
                      </span>
                      {stageName(task.stageId) && (
                        <span className="stage-badge">{stageName(task.stageId)}</span>
                      )}
                      <span className="muted">
                        {task.assigneeUserId ? userName(task.assigneeUserId) : "unassigned"}
                      </span>
                      {task.dueDate && <span className="task-due muted">{formatDue(task.dueDate)}</span>}
                    </div>
                    <div className="task-card-actions">
                      <button
                        type="button"
                        className="chip-button"
                        onClick={() => setPhotosTaskId(task.id)}
                      >
                        Photos{photoCount(task.id) > 0 ? ` (${photoCount(task.id)})` : ""}
                      </button>
                      {task.createdByUserId === user?.userId && (
                        <button
                          type="button"
                          className="chip-button"
                          onClick={() => setEditingTask(task)}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {columnTasks.length === 0 && <p className="muted board-empty">—</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
