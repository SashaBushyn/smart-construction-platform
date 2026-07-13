import { useEffect, useState } from "react";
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
  canManage,
  onSelect,
  onAddStage,
  onEditStage,
  onDeleteStage,
}: {
  projectId: number;
  stages: Stage[];
  selected: StageFilter;
  canManage: boolean;
  onSelect: (f: StageFilter) => void;
  onAddStage: () => void;
  onEditStage: (stage: Stage) => void;
  onDeleteStage: (stageId: number) => void;
}) {
  const { data } = useProjectTasks(projectId);
  const tasks = data ?? [];

  const [menuFor, setMenuFor] = useState<number | null>(null);

  // Закриваємо меню при кліку поза ним
  useEffect(() => {
    if (menuFor == null) return;
    function onDocClick() {
      setMenuFor(null);
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, [menuFor]);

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
          <div
            key={s.id}
            role="button"
            tabIndex={0}
            className={`stage-tile ${selected === s.id ? "selected" : ""}`}
            onClick={() => onSelect(s.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(s.id);
              }
            }}
          >
            <div className="stage-tile-name">
              <span className="stage-tile-name-text">
                {s.name}
                <span className={`stage-dot ${STATUS_DOT[s.status]}`} />
              </span>
              {canManage && (
                <span className="stage-menu">
                  <button
                    type="button"
                    className="stage-menu-btn"
                    aria-label="Stage actions"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuFor((cur) => (cur === s.id ? null : s.id));
                    }}
                  >
                    ⋯
                  </button>
                  {menuFor === s.id && (
                    <div className="stage-menu-dropdown" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="stage-menu-item"
                        onClick={() => {
                          setMenuFor(null);
                          onEditStage(s);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="stage-menu-item danger"
                        onClick={() => {
                          setMenuFor(null);
                          onDeleteStage(s.id);
                        }}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </span>
              )}
            </div>
            <div className="stage-tile-count">{countFor(s.id)}</div>
            <div className="stage-tile-sub muted">{range ?? "No dates"}</div>
          </div>
        );
      })}

      {canManage && (
        <button type="button" className="stage-tile stage-tile-add" onClick={onAddStage}>
          <div className="stage-tile-plus">+</div>
          <div className="stage-tile-sub">Add stage</div>
        </button>
      )}
    </div>
  );
}
