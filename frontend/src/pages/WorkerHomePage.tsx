import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useProjects } from "../api/useProjects";
import { useStages } from "../api/useStages";
import {
  useWorkerTasks,
  useProjectTaskCounts,
  useCompleteTask,
  useCreateTask,
} from "../api/useTasks";
import { useProjectDocuments } from "../api/useDocuments";
import {
  useTimeSummary,
  useLogTime,
  useDeleteTimeLog,
  useTodayTimeLogs,
  useUpdateTimeLog,
} from "../api/useTimeLogs";
import { STATUS_LABELS } from "../lib/statusLabels";
import { TASK_PRIORITIES, type Task, type TaskPriority } from "../api/tasks";
import type { TimeLog } from "../api/timelogs";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "../components/Modal";
import { TaskPhotos } from "../components/TaskPhotos";
import { TaskEditorModal } from "../components/TaskEditorModal";
import { AiAssistant } from "../components/AiAssistant";

function formatMinutes(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

function formatClock(totalSeconds: number): string {
  const h = String(Math.floor(totalSeconds / 3600)).padStart(2, "0");
  const m = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const s = String(totalSeconds % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
}

function formatLogTime(value: string): string {
  return new Date(value).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// Дедлайн: парсимо Y-M-D як локальну дату, щоб не було зсуву на день
function formatDue(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const COMPLETED_DAYS_KEY = "worker.completedDays";
type CompletedDays = 3 | 4 | 5;

function loadCompletedDays(): CompletedDays {
  const saved = localStorage.getItem(COMPLETED_DAYS_KEY);
  const n = Number(saved);
  return n === 4 || n === 5 ? n : 3;
}

export function WorkerHomePage() {
  const { user } = useAuth();
  const projectsQuery = useProjects();
  const summaryQuery = useTimeSummary();
  const logTime = useLogTime();
  const todayLogsQuery = useTodayTimeLogs();
  const updateTimeLog = useUpdateTimeLog();
  const deleteTimeLog = useDeleteTimeLog();

  const projects = projectsQuery.data?.content ?? [];
  const currentProject = projects[0] ?? null;
  const projectId = currentProject?.id ?? 0;
  const [completedDays, setCompletedDays] = useState<CompletedDays>(loadCompletedDays);

  const tasksQuery = useWorkerTasks(projectId, completedDays);
  const taskCountsQuery = useProjectTaskCounts(projectId);
  const stagesQuery = useStages(projectId);
  const docsQuery = useProjectDocuments(projectId);
  const completeTask = useCompleteTask(projectId);
  const createTask = useCreateTask(projectId);

  const tasks = projectId ? (tasksQuery.data ?? []) : [];
  const stages = projectId ? (stagesQuery.data ?? []) : [];
  const docs = projectId ? (docsQuery.data ?? []) : [];
  const stageName = (id: number | null) =>
    id == null ? null : (stages.find((s) => s.id === id)?.name ?? null);

  const completedTasks = tasks
    .filter((t) => t.status === "DONE")
    .sort((a, b) => {
      const aCompletedAt = new Date(a.completedAt ?? a.updatedAt).getTime();
      const bCompletedAt = new Date(b.completedAt ?? b.updatedAt).getTime();
      return aCompletedAt - bCompletedAt;
    });
  const taskCounts = taskCountsQuery.data;
  const totalCount = taskCounts?.total ?? tasks.length;
  const doneCount = taskCounts?.done ?? completedTasks.length;
  const progress = totalCount ? Math.round((doneCount / totalCount) * 100) : 0;
  const openMine = tasks.filter((t) => t.assigneeUserId === user?.userId && t.status !== "DONE").length;
  const photoCount = (taskId: number) =>
    docs.filter((d) => d.taskId === taskId && d.mimeType?.startsWith("image/")).length;

  const toDoTasks = tasks.filter((t) => t.status !== "DONE");
  const visibleTasks = [...toDoTasks, ...completedTasks];

  function changeCompletedDays(value: CompletedDays) {
    setCompletedDays(value);
    localStorage.setItem(COMPLETED_DAYS_KEY, String(value));
  }

  // Клієнтський секундомір; на Stop логить витрачений час у поточний проєкт
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [timerMsg, setTimerMsg] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);

  useEffect(() => {
    if (running) {
      intervalRef.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    }
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  async function stopTimer() {
    setRunning(false);
    const minutes = Math.round(seconds / 60);
    setSeconds(0);
    setTimerMsg(null);
    if (minutes >= 1 && projectId) {
      try {
        await logTime.mutateAsync({ projectId, minutes, note: "Timer" });
        setTimerMsg(`Logged ${formatMinutes(minutes)}.`);
      } catch (err) {
        setTimerMsg(getApiErrorMessage(err, "Failed to log time"));
      }
    } else {
      setTimerMsg("Nothing to log (under a minute).");
    }
  }

  // Додавання пропущеного часу через окремий діалог
  const [addTimeOpen, setAddTimeOpen] = useState(false);
  const [manualHours, setManualHours] = useState("");
  const [manualMins, setManualMins] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [manualError, setManualError] = useState<string | null>(null);
  const [photosTaskId, setPhotosTaskId] = useState<number | null>(null);
  const [editingTimeLog, setEditingTimeLog] = useState<TimeLog | null>(null);
  const [editHours, setEditHours] = useState("");
  const [editMins, setEditMins] = useState("");
  const [editTimeError, setEditTimeError] = useState<string | null>(null);
  const [deletingTimeLog, setDeletingTimeLog] = useState<TimeLog | null>(null);
  const [deleteTimeError, setDeleteTimeError] = useState<string | null>(null);
  const [addTaskOpen, setAddTaskOpen] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDescription, setNewTaskDescription] = useState("");
  const [newTaskStage, setNewTaskStage] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<TaskPriority>("MEDIUM");
  const [newTaskDueDate, setNewTaskDueDate] = useState("");
  const [newTaskAssignToMe, setNewTaskAssignToMe] = useState(false);
  const [newTaskError, setNewTaskError] = useState<string | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [aiOpen, setAiOpen] = useState(false);

  async function handleManualLog(e: FormEvent) {
    e.preventDefault();
    setManualError(null);
    const hours = Number(manualHours) || 0;
    const mins = Number(manualMins) || 0;
    const minutes = hours * 60 + mins;
    const note = manualNote.trim();
    if (hours < 0 || mins < 0 || mins > 59 || minutes < 1 || minutes > 24 * 60) {
      setManualError("Enter a duration between 1 minute and 24 hours.");
      return;
    }
    if (!note) {
      setManualError("Explain why this time is being added.");
      return;
    }
    if (!projectId) return;
    try {
      await logTime.mutateAsync({ projectId, minutes, note });
      setManualHours("");
      setManualMins("");
      setManualNote("");
      setAddTimeOpen(false);
      setTimerMsg(`Added ${formatMinutes(minutes)} to today's time.`);
    } catch (err) {
      setManualError(getApiErrorMessage(err, "Failed to add time entry"));
    }
  }

  function openTimeCorrection(log: TimeLog) {
    setEditingTimeLog(log);
    setEditHours(String(Math.floor(log.minutes / 60)));
    setEditMins(String(log.minutes % 60));
    setEditTimeError(null);
  }

  async function handleTimeCorrection(e: FormEvent) {
    e.preventDefault();
    if (!editingTimeLog) return;
    setEditTimeError(null);
    const hours = Number(editHours) || 0;
    const mins = Number(editMins) || 0;
    const minutes = hours * 60 + mins;
    if (hours < 0 || mins < 0 || mins > 59 || minutes < 1 || minutes > 24 * 60) {
      setEditTimeError("Enter a duration between 1 minute and 24 hours.");
      return;
    }
    try {
      await updateTimeLog.mutateAsync({ id: editingTimeLog.id, minutes });
      setEditingTimeLog(null);
      setTimerMsg(`Today's entry corrected to ${formatMinutes(minutes)}.`);
    } catch (err) {
      setEditTimeError(getApiErrorMessage(err, "Failed to correct time entry"));
    }
  }

  async function handleDeleteTimeLog() {
    if (!deletingTimeLog) return;
    setDeleteTimeError(null);
    try {
      await deleteTimeLog.mutateAsync(deletingTimeLog.id);
      setDeletingTimeLog(null);
      setTimerMsg("Today's entry deleted.");
    } catch (err) {
      setDeleteTimeError(getApiErrorMessage(err, "Failed to delete time entry"));
    }
  }

  async function handleCreateTask(e: FormEvent) {
    e.preventDefault();
    if (!projectId) return;
    setNewTaskError(null);
    try {
      await createTask.mutateAsync({
        projectId,
        title: newTaskTitle.trim(),
        description: newTaskDescription.trim(),
        stageId: newTaskStage ? Number(newTaskStage) : null,
        priority: newTaskPriority,
        dueDate: newTaskDueDate || null,
        assigneeUserId: newTaskAssignToMe ? user?.userId : null,
      });
      setNewTaskTitle("");
      setNewTaskDescription("");
      setNewTaskStage("");
      setNewTaskPriority("MEDIUM");
      setNewTaskDueDate("");
      setNewTaskAssignToMe(false);
      setAddTaskOpen(false);
    } catch (err) {
      setNewTaskError(getApiErrorMessage(err, "Failed to create task"));
    }
  }

  // Один рядок чек-листа
  function renderTask(t: Task) {
    const done = t.status === "DONE";
    return (
      <li key={t.id} className={`check-task${done ? " is-done" : ""}`}>
        <label className="check-task-main">
          <input
            type="checkbox"
            checked={done}
            disabled={completeTask.isPending}
            onChange={(e) => completeTask.mutate({ taskId: t.id, completed: e.target.checked })}
          />
          <span className="check-task-body">
            <span className="check-task-title">{t.title}</span>
            <span className="check-task-meta">
              <span className={`priority priority-${t.priority.toLowerCase()}`}>{t.priority}</span>
              {stageName(t.stageId) && <span className="stage-badge">{stageName(t.stageId)}</span>}
              {t.dueDate && <span className="task-due muted">📅 {formatDue(t.dueDate)}</span>}
              {t.assigneeUserId === user?.userId && <span className="worker-task-mine">You</span>}
            </span>
          </span>
        </label>
        <span className="check-task-actions">
          <button
            type="button"
            className="chip-button check-task-photos"
            onClick={() => setPhotosTaskId(t.id)}
          >
            📷 {photoCount(t.id) || "Photos"}
          </button>
          {t.createdByUserId === user?.userId && (
            <button type="button" className="chip-button" onClick={() => setEditingTask(t)}>
              Edit
            </button>
          )}
        </span>
      </li>
    );
  }

  const summary = summaryQuery.data;
  const photosTask = tasks.find((t) => t.id === photosTaskId) ?? null;
  const firstName = user?.fullName?.split(/\s+/)[0] ?? "there";

  if (projectsQuery.isLoading) {
    return <div className="page"><p className="muted">Loading…</p></div>;
  }

  return (
    <div className="page">
      <h1 className="worker-greeting">Good day, {firstName} 👋</h1>

      {!currentProject && (
        <p className="muted">
          You're not assigned to any project yet. A manager needs to add you to a project team.
        </p>
      )}

      {currentProject && (
        <>
          <div className="worker-layout">
            <div>
              {/* Поточний проєкт */}
              <section className="card worker-project-card">
                <span className="badge">Current project</span>
                <h2>{currentProject.name}</h2>
                <p className="muted">📍 {currentProject.address ?? "—"}</p>
                <div className="worker-progress-row">
                  <span>{STATUS_LABELS[currentProject.status]}</span>
                  <span className="worker-progress-pct">{progress}%</span>
                </div>
                <div className="worker-progress-track">
                  <div className="worker-progress-fill" style={{ width: `${progress}%` }} />
                </div>
                <Link to={`/projects/${currentProject.id}`} className="button-secondary worker-view-link">
                  View project →
                </Link>
              </section>

              {/* Чек-лист задач */}
              <div className="page-header worker-task-header" style={{ marginTop: "1.5rem" }}>
                <h2>My tasks</h2>
                <div className="worker-task-header-actions">
                  <span className="muted">{doneCount} / {totalCount} done</span>
                  {doneCount > 0 && (
                    <select
                      className="inline-select"
                      aria-label="Completed task history"
                      value={String(completedDays)}
                      onChange={(e) =>
                        changeCompletedDays(Number(e.target.value) as CompletedDays)
                      }
                    >
                      <option value="3">Last 3 days</option>
                      <option value="4">Last 4 days</option>
                      <option value="5">Last 5 days</option>
                    </select>
                  )}
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setAiOpen(true)}
                  >
                    ✨ AI assistant
                  </button>
                  <button
                    type="button"
                    className="button-primary worker-add-task"
                    onClick={() => {
                      setNewTaskError(null);
                      setAddTaskOpen(true);
                    }}
                  >
                    Add task
                  </button>
                </div>
              </div>

              {tasksQuery.isLoading && <p className="muted">Loading tasks…</p>}
              {!tasksQuery.isLoading && !taskCountsQuery.isLoading && totalCount === 0 && (
                <p className="muted">No tasks yet.</p>
              )}

              {visibleTasks.length > 0 && (
                <ul className="check-list">{visibleTasks.map(renderTask)}</ul>
              )}
              {!tasksQuery.isLoading && visibleTasks.length === 0 && totalCount > 0 && (
                <p className="muted">No active or recently completed tasks.</p>
              )}
            </div>

            {/* Бічна панель: час + підсумок */}
            <aside>
              <section className="card time-panel">
                <h3>Time tracking</h3>
                <div className="time-clock">{formatClock(seconds)}</div>
                <div className="time-clock-label muted">
                  Current session {running ? "· running" : ""}
                </div>
                <div className="time-buttons">
                  {!running ? (
                    <button type="button" className="button-primary" onClick={() => setRunning(true)}>
                      ▶ Start
                    </button>
                  ) : (
                    <button type="button" className="button-secondary" onClick={() => setRunning(false)}>
                      ⏸ Pause
                    </button>
                  )}
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={stopTimer}
                    disabled={seconds === 0 || logTime.isPending}
                  >
                    ⏹ Stop
                  </button>
                </div>
                {timerMsg && <p className="muted time-msg">{timerMsg}</p>}

                <button
                  type="button"
                  className="button-secondary time-add-entry"
                  onClick={() => {
                    setManualError(null);
                    setAddTimeOpen(true);
                  }}
                >
                  ＋ Add time entry
                </button>

                <dl className="time-totals">
                  <div><dt>Today</dt><dd>{summary ? formatMinutes(summary.todayMinutes) : "—"}</dd></div>
                  <div><dt>This week</dt><dd>{summary ? formatMinutes(summary.weekMinutes) : "—"}</dd></div>
                  <div><dt>This month</dt><dd>{summary ? formatMinutes(summary.monthMinutes) : "—"}</dd></div>
                </dl>

                <div className="today-logs">
                  <div className="today-logs-heading">Today's entries</div>
                  {todayLogsQuery.isLoading && <p className="muted time-msg">Loading entries…</p>}
                  {!todayLogsQuery.isLoading && (todayLogsQuery.data?.length ?? 0) === 0 && (
                    <p className="muted time-msg">No time logged today.</p>
                  )}
                  {(todayLogsQuery.data?.length ?? 0) > 0 && (
                    <ul className="today-log-list">
                      {todayLogsQuery.data?.map((entry) => (
                        <li key={entry.id} className="today-log-item">
                          <span className="today-log-details">
                            <span>{entry.note || "Time entry"}</span>
                            <span className="muted">{formatLogTime(entry.createdAt)}</span>
                          </span>
                          <strong>{formatMinutes(entry.minutes)}</strong>
                          <span className="today-log-actions">
                            <button
                              type="button"
                              className="today-log-action"
                              aria-label={`Edit ${entry.note || "time entry"} at ${formatLogTime(entry.createdAt)}`}
                              title="Correct time"
                              onClick={() => openTimeCorrection(entry)}
                            >
                              ✎
                            </button>
                            <button
                              type="button"
                              className="today-log-action danger"
                              aria-label={`Delete ${entry.note || "time entry"} at ${formatLogTime(entry.createdAt)}`}
                              title="Delete time entry"
                              onClick={() => {
                                setDeleteTimeError(null);
                                setDeletingTimeLog(entry);
                              }}
                            >
                              🗑
                            </button>
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <section className="card">
                <h3>My summary</h3>
                <dl className="time-totals">
                  <div><dt>Open tasks (mine)</dt><dd>{openMine}</dd></div>
                  <div><dt>Completed (project)</dt><dd>{doneCount}</dd></div>
                  <div><dt>Logged this week</dt><dd>{summary ? formatMinutes(summary.weekMinutes) : "—"}</dd></div>
                </dl>
              </section>
            </aside>
          </div>

          <Modal
            open={photosTask != null}
            onClose={() => setPhotosTaskId(null)}
            title={photosTask ? `Photos · ${photosTask.title}` : "Photos"}
          >
            {photosTask && <TaskPhotos taskId={photosTask.id} projectId={projectId} canUpload />}
          </Modal>

          <Modal open={addTaskOpen} onClose={() => setAddTaskOpen(false)} title="Add task">
            <form className="form" onSubmit={handleCreateTask}>
              <label>
                Title
                <input
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  required
                  autoFocus
                />
              </label>
              <label>
                Description
                <textarea
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  rows={3}
                />
              </label>
              <label>
                Stage
                <select value={newTaskStage} onChange={(e) => setNewTaskStage(e.target.value)}>
                  <option value="">No stage</option>
                  {stages.map((stage) => (
                    <option key={stage.id} value={stage.id}>
                      {stage.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Priority
                <select
                  value={newTaskPriority}
                  onChange={(e) => setNewTaskPriority(e.target.value as TaskPriority)}
                >
                  {TASK_PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Due date
                <input
                  type="date"
                  value={newTaskDueDate}
                  onChange={(e) => setNewTaskDueDate(e.target.value)}
                />
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={newTaskAssignToMe}
                  onChange={(e) => setNewTaskAssignToMe(e.target.checked)}
                />
                Assign to me
              </label>
              {newTaskError && <p className="form-error">{newTaskError}</p>}
              <div className="form-actions">
                <button type="submit" disabled={createTask.isPending}>
                  {createTask.isPending ? "Adding…" : "Add task"}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setAddTaskOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>

          <TaskEditorModal
            task={editingTask}
            projectId={projectId}
            stages={stages}
            onClose={() => setEditingTask(null)}
          />

          <AiAssistant
            projectId={projectId}
            stages={stages}
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            canCreateStages={false}
          />

          <Modal
            open={editingTimeLog != null}
            onClose={() => setEditingTimeLog(null)}
            title="Correct today's time"
          >
            <form className="form" onSubmit={handleTimeCorrection}>
              <div className="time-edit-fields">
                <label>
                  Hours
                  <input
                    type="number"
                    min="0"
                    max="24"
                    value={editHours}
                    onChange={(e) => setEditHours(e.target.value)}
                    autoFocus
                  />
                </label>
                <label>
                  Minutes
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={editMins}
                    onChange={(e) => setEditMins(e.target.value)}
                  />
                </label>
              </div>
              {editTimeError && <p className="form-error">{editTimeError}</p>}
              <div className="form-actions">
                <button type="submit" disabled={updateTimeLog.isPending}>
                  {updateTimeLog.isPending ? "Saving…" : "Save correction"}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setEditingTimeLog(null)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>

          <Modal
            open={addTimeOpen}
            onClose={() => setAddTimeOpen(false)}
            title="Add time entry"
          >
            <form className="form" onSubmit={handleManualLog}>
              <div className="time-edit-fields">
                <label>
                  Hours
                  <input
                    type="number"
                    min="0"
                    max="24"
                    value={manualHours}
                    onChange={(e) => setManualHours(e.target.value)}
                    placeholder="0"
                    autoFocus
                  />
                </label>
                <label>
                  Minutes
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={manualMins}
                    onChange={(e) => setManualMins(e.target.value)}
                    placeholder="0"
                  />
                </label>
              </div>
              <label>
                Reason for adding time
                <textarea
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="For example: forgot to start the timer"
                  required
                />
              </label>
              {manualError && <p className="form-error">{manualError}</p>}
              <div className="form-actions">
                <button type="submit" disabled={logTime.isPending}>
                  {logTime.isPending ? "Adding…" : "Add time"}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setAddTimeOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </form>
          </Modal>

          <Modal
            open={deletingTimeLog != null}
            onClose={() => setDeletingTimeLog(null)}
            title="Delete time entry"
          >
            <div className="form">
              <p>
                Delete {deletingTimeLog?.note?.toLowerCase() || "this"} entry of{" "}
                {deletingTimeLog ? formatMinutes(deletingTimeLog.minutes) : ""}? This cannot be undone.
              </p>
              {deleteTimeError && <p className="form-error">{deleteTimeError}</p>}
              <div className="form-actions">
                <button
                  type="button"
                  className="button-secondary button-danger"
                  onClick={handleDeleteTimeLog}
                  disabled={deleteTimeLog.isPending}
                >
                  {deleteTimeLog.isPending ? "Deleting…" : "Delete"}
                </button>
                <button
                  type="button"
                  className="button-secondary"
                  onClick={() => setDeletingTimeLog(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </Modal>
        </>
      )}
    </div>
  );
}
