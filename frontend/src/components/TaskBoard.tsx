import { useState, type FormEvent } from "react";
import {
  useProjectTasks,
  useCreateTask,
  useUpdateTaskStatus,
  useAssignTask,
  useDeleteTask,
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

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "TODO", label: "To do" },
  { status: "IN_PROGRESS", label: "In progress" },
  { status: "DONE", label: "Done" },
];

// Парсимо Y-M-D як локальну дату, щоб не було зсуву на день
function formatDue(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

// Дозволені переходи (дзеркалять стейт-машину task-service):
// TODO <-> IN_PROGRESS, IN_PROGRESS -> DONE, DONE термінальний.
const NEXT_MOVES: Record<TaskStatus, { to: TaskStatus; label: string }[]> = {
  TODO: [{ to: "IN_PROGRESS", label: "Start →" }],
  IN_PROGRESS: [
    { to: "TODO", label: "← To do" },
    { to: "DONE", label: "Complete →" },
  ],
  DONE: [],
};

export function TaskBoard({
  projectId,
  stages,
  stageFilter,
  canUploadPhotos,
}: {
  projectId: number;
  stages: Stage[];
  stageFilter: StageFilter;
  canUploadPhotos: boolean;
}) {
  const tasksQuery = useProjectTasks(projectId);
  const membersQuery = useProjectMembers(projectId);
  const memberUserIds = (membersQuery.data ?? []).map((member) => member.userId);
  const usersQuery = useWorkerUsers(memberUserIds);
  const docsQuery = useProjectDocuments(projectId);
  const createTask = useCreateTask(projectId);
  const updateStatus = useUpdateTaskStatus(projectId);
  const assignTask = useAssignTask(projectId);
  const deleteTask = useDeleteTask(projectId);

  const users = usersQuery.data ?? [];
  const userName = (id: number | null) =>
    id == null ? null : (users.find((u) => u.id === id)?.fullName ?? `#${id}`);

  // Кількість фото (зображень) на задачу - з документів проєкту
  const docs = docsQuery.data ?? [];
  const photoCount = (taskId: number) =>
    docs.filter((d) => d.taskId === taskId && d.mimeType?.startsWith("image/")).length;

  const [photosTaskId, setPhotosTaskId] = useState<number | null>(null);

  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [assignee, setAssignee] = useState("");
  const [taskStage, setTaskStage] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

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
        priority,
        assigneeUserId: assignee ? Number(assignee) : null,
        dueDate: dueDate || null,
      });
      setTitle("");
      setPriority("MEDIUM");
      setAssignee("");
      setTaskStage("");
      setDueDate("");
      setOpen(false);
    } catch (err) {
      setFormError(getApiErrorMessage(err, "Failed to create task"));
    }
  }

  function handleAssign(task: Task, userId: number) {
    assignTask.mutate({ taskId: task.id, assigneeUserId: userId });
  }

  return (
    <div>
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

      <div className="board">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="board-column">
              <div className="board-column-header">
                {col.label} <span className="board-count">{colTasks.length}</span>
              </div>
              {colTasks.map((task) => (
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
                    {task.dueDate && <span className="task-due muted">📅 {formatDue(task.dueDate)}</span>}
                  </div>
                  <div className="task-card-actions">
                    {NEXT_MOVES[task.status].map((move) => (
                      <button
                        key={move.to}
                        type="button"
                        className="chip-button"
                        onClick={() => updateStatus.mutate({ taskId: task.id, status: move.to })}
                      >
                        {move.label}
                      </button>
                    ))}
                    <select
                      className="inline-select task-assignee-select"
                      value={
                        users.some((u) => u.id === task.assigneeUserId)
                          ? String(task.assigneeUserId)
                          : ""
                      }
                      onChange={(e) => {
                        if (e.target.value) handleAssign(task, Number(e.target.value));
                      }}
                      disabled={assignTask.isPending}
                    >
                      <option value="">Assign worker…</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.fullName}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className="chip-button"
                      onClick={() => setPhotosTaskId(task.id)}
                    >
                      📷 {photoCount(task.id) || "Photos"}
                    </button>
                    <button
                      type="button"
                      className="chip-button danger"
                      onClick={() => deleteTask.mutate(task.id)}
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {colTasks.length === 0 && <p className="muted board-empty">—</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
