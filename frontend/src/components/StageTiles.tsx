import { useProjectTasks } from "../api/useTasks";
import type { Stage, StageFilter, StageStatus } from "../api/stages";

// Крапка-індикатор статусу стейджа
const STATUS_DOT: Record<StageStatus, string> = {
  PLANNED: "dot-planned",
  IN_PROGRESS: "dot-in-progress",
  ON_HOLD: "dot-on-hold",
  COMPLETED: "dot-completed",
  CANCELLED: "dot-cancelled",
};

function formatRange(start: string | null, end: string | null): string | null {
  // Парсимо Y-M-D як локальну дату, щоб уникнути зсуву на день (ISO-рядок → UTC).
  const fmt = (d: string) => {
    const [y, m, day] = d.split("-").map(Number);
    return new Date(y, m - 1, day).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  };
  if (start && end) return `${fmt(start)} – ${fmt(end)}`;
  if (start) return `From ${fmt(start)}`;
  if (end) return `Until ${fmt(end)}`;
  return null;
}

export function StageTiles({
  projectId,
  stages,
  selected,
  onSelect,
  onAddStage,
}: {
  projectId: number;
  stages: Stage[];
  selected: StageFilter;
  onSelect: (f: StageFilter) => void;
  onAddStage: () => void;
}) {
  const { data } = useProjectTasks(projectId);
  const tasks = data ?? [];

  const total = tasks.length;
  const noStageCount = tasks.filter((t) => t.stageId == null).length;
  const countFor = (stageId: number) => tasks.filter((t) => t.stageId === stageId).length;

  return (
    <div className="stage-tiles">
      <button
        type="button"
        className={`stage-tile ${selected === "all" ? "selected" : ""}`}
        onClick={() => onSelect("all")}
      >
        <div className="stage-tile-name">All Tasks</div>
        <div className="stage-tile-count">{total}</div>
        <div className="stage-tile-sub muted">View all tasks</div>
      </button>

      <button
        type="button"
        className={`stage-tile ${selected === "none" ? "selected" : ""}`}
        onClick={() => onSelect("none")}
      >
        <div className="stage-tile-name">General</div>
        <div className="stage-tile-count">{noStageCount}</div>
        <div className="stage-tile-sub muted">No stage</div>
      </button>

      {stages.map((s) => {
        const range = formatRange(s.plannedStartDate, s.plannedEndDate);
        return (
          <button
            type="button"
            key={s.id}
            className={`stage-tile ${selected === s.id ? "selected" : ""}`}
            onClick={() => onSelect(s.id)}
          >
            <div className="stage-tile-name">
              {s.name}
              <span className={`stage-dot ${STATUS_DOT[s.status]}`} />
            </div>
            <div className="stage-tile-count">{countFor(s.id)}</div>
            <div className="stage-tile-sub muted">{range ?? "No dates"}</div>
          </button>
        );
      })}

      <button type="button" className="stage-tile stage-tile-add" onClick={onAddStage}>
        <div className="stage-tile-plus">+</div>
        <div className="stage-tile-sub">Add stage</div>
      </button>
    </div>
  );
}
