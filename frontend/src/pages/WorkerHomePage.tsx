import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";
import { useProjects } from "../api/useProjects";
import { useStages } from "../api/useStages";
import { useProjectTasks, useCompleteTask } from "../api/useTasks";
import { useProjectDocuments } from "../api/useDocuments";
import { useTimeSummary, useLogTime } from "../api/useTimeLogs";
import { STATUS_LABELS } from "../lib/statusLabels";
import type { Task } from "../api/tasks";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "../components/Modal";
import { TaskPhotos } from "../components/TaskPhotos";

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

// Дедлайн: парсимо Y-M-D як локальну дату, щоб не було зсуву на день
function formatDue(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

const COMPLETED_DAYS_KEY = "worker.completedDays";
type CompletedDays = 2 | 3 | 4 | 5 | "all";

function loadCompletedDays(): CompletedDays {
  const saved = localStorage.getItem(COMPLETED_DAYS_KEY);
  if (saved === "all") return "all";
  const n = Number(saved);
  return n === 2 || n === 4 || n === 5 ? n : 3;
}

export function WorkerHomePage() {
  const { user } = useAuth();
  const projectsQuery = useProjects();
  const summaryQuery = useTimeSummary();
  const logTime = useLogTime();

  const projects = projectsQuery.data?.content ?? [];
  const currentProject = projects[0] ?? null;
  const projectId = currentProject?.id ?? 0;

  const tasksQuery = useProjectTasks(projectId);
  const stagesQuery = useStages(projectId);
  const docsQuery = useProjectDocuments(projectId);
  const completeTask = useCompleteTask(projectId);

  const tasks = projectId ? (tasksQuery.data ?? []) : [];
  const stages = projectId ? (stagesQuery.data ?? []) : [];
  const docs = projectId ? (docsQuery.data ?? []) : [];
  const stageName = (id: number | null) =>
    id == null ? null : (stages.find((s) => s.id === id)?.name ?? null);

  const doneCount = tasks.filter((t) => t.status === "DONE").length;
  const progress = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  const openMine = tasks.filter((t) => t.assigneeUserId === user?.userId && t.status !== "DONE").length;
  const photoCount = (taskId: number) =>
    docs.filter((d) => d.taskId === taskId && d.mimeType?.startsWith("image/")).length;

  const toDoTasks = tasks.filter((t) => t.status !== "DONE");
  const completedTasks = tasks.filter((t) => t.status === "DONE");

  // Фільтр давності лише для завершених (за датою створення), щоб не накопичувалась історія
  const [completedDays, setCompletedDays] = useState<CompletedDays>(loadCompletedDays);

  function changeCompletedDays(value: CompletedDays) {
    setCompletedDays(value);
    localStorage.setItem(COMPLETED_DAYS_KEY, String(value));
  }

  const visibleCompleted =
    completedDays === "all"
      ? completedTasks
      : completedTasks.filter((t) => {
          const cutoff = new Date();
          cutoff.setHours(0, 0, 0, 0);
          cutoff.setDate(cutoff.getDate() - (completedDays - 1));
          return new Date(t.createdAt).getTime() >= cutoff.getTime();
        });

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

  // Ручний запис часу (години + хвилини)
  const [manualHours, setManualHours] = useState("");
  const [manualMins, setManualMins] = useState("");
  const [manualMsg, setManualMsg] = useState<string | null>(null);
  const [photosTaskId, setPhotosTaskId] = useState<number | null>(null);

  async function handleManualLog(e: FormEvent) {
    e.preventDefault();
    setManualMsg(null);
    const minutes = (Number(manualHours) || 0) * 60 + (Number(manualMins) || 0);
    if (minutes <= 0 || !projectId) return;
    try {
      await logTime.mutateAsync({ projectId, minutes, note: "Manual" });
      setManualHours("");
      setManualMins("");
      setManualMsg(`Logged ${formatMinutes(minutes)}.`);
    } catch (err) {
      setManualMsg(getApiErrorMessage(err, "Failed to log time"));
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
        <button
          type="button"
          className="chip-button check-task-photos"
          onClick={() => setPhotosTaskId(t.id)}
        >
          📷 {photoCount(t.id) || "Photos"}
        </button>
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
              <div className="page-header" style={{ marginTop: "1.5rem" }}>
                <h2>My tasks</h2>
                <span className="muted">{doneCount} / {tasks.length} done</span>
              </div>

              {tasksQuery.isLoading && <p className="muted">Loading tasks…</p>}
              {!tasksQuery.isLoading && tasks.length === 0 && <p className="muted">No tasks yet.</p>}

              {toDoTasks.length > 0 && <ul className="check-list">{toDoTasks.map(renderTask)}</ul>}
              {!tasksQuery.isLoading && toDoTasks.length === 0 && tasks.length > 0 && (
                <p className="muted">All done — nice work! 🎉</p>
              )}

              {completedTasks.length > 0 && (
                <>
                  <div className="check-completed-head-row">
                    <h3 className="check-completed-head muted">
                      Completed ({visibleCompleted.length}
                      {completedDays !== "all" && visibleCompleted.length !== completedTasks.length
                        ? ` of ${completedTasks.length}`
                        : ""}
                      )
                    </h3>
                    <select
                      className="inline-select"
                      value={String(completedDays)}
                      onChange={(e) =>
                        changeCompletedDays(
                          e.target.value === "all" ? "all" : (Number(e.target.value) as CompletedDays),
                        )
                      }
                    >
                      <option value="2">Last 2 days</option>
                      <option value="3">Last 3 days</option>
                      <option value="4">Last 4 days</option>
                      <option value="5">Last 5 days</option>
                      <option value="all">All</option>
                    </select>
                  </div>
                  {visibleCompleted.length > 0 ? (
                    <ul className="check-list check-list-done">{visibleCompleted.map(renderTask)}</ul>
                  ) : (
                    <p className="muted">No tasks completed in this window.</p>
                  )}
                </>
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

                <form onSubmit={handleManualLog} className="time-manual">
                  <div className="time-manual-label muted">Log time manually</div>
                  <div className="time-manual-row">
                    <div className="time-manual-field">
                      <input
                        type="number"
                        min="0"
                        value={manualHours}
                        onChange={(e) => setManualHours(e.target.value)}
                        placeholder="0"
                      />
                      <span>h</span>
                    </div>
                    <div className="time-manual-field">
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={manualMins}
                        onChange={(e) => setManualMins(e.target.value)}
                        placeholder="0"
                      />
                      <span>m</span>
                    </div>
                    <button
                      type="submit"
                      disabled={(!manualHours && !manualMins) || logTime.isPending}
                    >
                      Log
                    </button>
                  </div>
                  {manualMsg && <p className="muted time-msg">{manualMsg}</p>}
                </form>

                <dl className="time-totals">
                  <div><dt>Today</dt><dd>{summary ? formatMinutes(summary.todayMinutes) : "—"}</dd></div>
                  <div><dt>This week</dt><dd>{summary ? formatMinutes(summary.weekMinutes) : "—"}</dd></div>
                  <div><dt>This month</dt><dd>{summary ? formatMinutes(summary.monthMinutes) : "—"}</dd></div>
                </dl>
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
        </>
      )}
    </div>
  );
}
