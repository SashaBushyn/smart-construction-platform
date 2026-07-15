import { useProjectTasks } from "../api/useTasks";
import type { TaskPriority } from "../api/tasks";

// Пріоритети в порядку показу + клас-колір для смужки
const PRIORITY_ROWS: { key: TaskPriority; label: string; cls: string }[] = [
  { key: "URGENT", label: "Urgent", cls: "bar-urgent" },
  { key: "HIGH", label: "High", cls: "bar-high" },
  { key: "MEDIUM", label: "Medium", cls: "bar-medium" },
  { key: "LOW", label: "Low", cls: "bar-low" },
];

function formatDate(d: string): string {
  const [y, m, day] = d.split("-").map(Number);
  return new Date(y, m - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function ProjectOverview({ projectId }: { projectId: number }) {
  const { data } = useProjectTasks(projectId);
  const tasks = (data ?? []).filter((task) => task.status !== "CANCELED");

  const total = tasks.length;
  const done = tasks.filter((t) => t.status === "DONE").length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const priorityCounts = PRIORITY_ROWS.map((r) => ({
    ...r,
    count: tasks.filter((t) => t.priority === r.key).length,
  }));
  const maxPriority = Math.max(1, ...priorityCounts.map((p) => p.count));

  const upcoming = tasks
    .filter((t) => t.dueDate && t.status !== "DONE")
    .sort((a, b) => (a.dueDate! < b.dueDate! ? -1 : 1))
    .slice(0, 5);

  return (
    <aside className="overview">
      <h3 className="overview-title">Project overview</h3>

      <div className="overview-top">
        <div>
          <div className="overview-stat">{total}</div>
          <div className="overview-stat-label muted">Total tasks</div>
          <div className="overview-stat" style={{ marginTop: "0.6rem" }}>
            {done}
          </div>
          <div className="overview-stat-label muted">Completed</div>
        </div>
        <div className="donut" aria-label={`${pct}% done`}>
          <svg viewBox="0 0 36 36">
            <circle className="donut-track" cx="18" cy="18" r="15.915" />
            <circle
              className="donut-value"
              cx="18"
              cy="18"
              r="15.915"
              strokeDasharray={`${pct} ${100 - pct}`}
              strokeDashoffset="25"
            />
          </svg>
          <div className="donut-label">
            <span className="donut-pct">{pct}%</span>
            <span className="muted">Done</span>
          </div>
        </div>
      </div>

      <h4 className="overview-subtitle">Tasks by priority</h4>
      <div className="priority-bars">
        {priorityCounts.map((p) => (
          <div key={p.key} className="priority-bar-row">
            <span className="priority-bar-label muted">{p.label}</span>
            <span className="priority-bar-track">
              <span
                className={`priority-bar-fill ${p.cls}`}
                style={{ width: `${(p.count / maxPriority) * 100}%` }}
              />
            </span>
            <span className="priority-bar-count">{p.count}</span>
          </div>
        ))}
      </div>

      <h4 className="overview-subtitle">Upcoming deadlines</h4>
      {upcoming.length === 0 ? (
        <p className="muted overview-empty">No upcoming deadlines.</p>
      ) : (
        <ul className="deadline-list">
          {upcoming.map((t) => (
            <li key={t.id}>
              <span className="deadline-title">{t.title}</span>
              <span className="deadline-date">{formatDate(t.dueDate!)}</span>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
