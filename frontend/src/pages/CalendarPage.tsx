import { useState } from "react";
import { Link } from "react-router-dom";
import { useQueries } from "@tanstack/react-query";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import type { EventClickArg, EventContentArg, EventInput } from "@fullcalendar/core";
import { useProjects } from "../api/useProjects";
import { listProjectTasks, type Task, type TaskStatus } from "../api/tasks";
import { listStages, type Stage } from "../api/stages";
import type { Project } from "../api/projects";
import { STATUS_LABELS } from "../lib/statusLabels";
import { Modal } from "../components/Modal";

type CalendarTypeFilter = "ALL" | "TASK" | "STAGE";

type CalendarSelection =
  | { kind: "TASK"; project: Project; task: Task }
  | { kind: "STAGE"; project: Project; stage: Stage };

const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  DONE: "Done",
  CANCELED: "Canceled",
};

function formatDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// FullCalendar treats an all-day end as exclusive, while stage plannedEndDate is inclusive.
function exclusiveEnd(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  const next = new Date(Date.UTC(year, month - 1, day + 1));
  return next.toISOString().slice(0, 10);
}

export function CalendarPage() {
  const projectsQuery = useProjects();
  const projects = projectsQuery.data?.content ?? [];
  const [projectFilter, setProjectFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState<CalendarTypeFilter>("ALL");
  const [selection, setSelection] = useState<CalendarSelection | null>(null);

  const taskQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["calendar", "tasks", project.id],
      queryFn: () => listProjectTasks(project.id),
      staleTime: 60_000,
    })),
  });
  const stageQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: ["calendar", "stages", project.id],
      queryFn: () => listStages(project.id),
      staleTime: 60_000,
    })),
  });

  const taskItems = projects.flatMap((project, index) =>
    (taskQueries[index]?.data ?? []).map((task) => ({ project, task })),
  );
  const stageItems = projects.flatMap((project, index) =>
    (stageQueries[index]?.data ?? []).map((stage) => ({ project, stage })),
  );

  const projectMatches = (projectId: number) =>
    projectFilter === "ALL" || projectId === Number(projectFilter);

  const events: EventInput[] = [
    ...(typeFilter !== "STAGE"
      ? taskItems
          .filter(
            ({ project, task }) =>
              projectMatches(project.id) && task.dueDate != null && task.status !== "CANCELED",
          )
          .map(({ project, task }): EventInput => ({
            id: `task-${task.id}`,
            title: task.title,
            start: task.dueDate!,
            allDay: true,
            classNames: [
              "calendar-event-task",
              `calendar-priority-${task.priority.toLowerCase()}`,
              ...(task.status === "DONE" ? ["calendar-event-complete"] : []),
            ],
            extendedProps: {
              kind: "TASK",
              itemId: task.id,
              projectId: project.id,
              projectName: project.name,
            },
          }))
      : []),
    ...(typeFilter !== "TASK"
      ? stageItems
          .filter(
            ({ project, stage }) =>
              projectMatches(project.id) &&
              stage.status !== "CANCELLED" &&
              (stage.plannedStartDate != null || stage.plannedEndDate != null),
          )
          .map(({ project, stage }): EventInput => {
            const start = stage.plannedStartDate ?? stage.plannedEndDate!;
            const endDate = stage.plannedEndDate ?? stage.plannedStartDate!;
            return {
              id: `stage-${stage.id}`,
              title: stage.name,
              start,
              end: exclusiveEnd(endDate),
              allDay: true,
              classNames: [
                "calendar-event-stage",
                ...(stage.status === "COMPLETED" ? ["calendar-event-complete"] : []),
              ],
              extendedProps: {
                kind: "STAGE",
                itemId: stage.id,
                projectId: project.id,
                projectName: project.name,
              },
            };
          })
      : []),
  ];

  const loading =
    projectsQuery.isLoading ||
    taskQueries.some((query) => query.isLoading) ||
    stageQueries.some((query) => query.isLoading);
  const hasError =
    projectsQuery.isError ||
    taskQueries.some((query) => query.isError) ||
    stageQueries.some((query) => query.isError);

  function handleEventClick(info: EventClickArg) {
    const props = info.event.extendedProps as {
      kind: "TASK" | "STAGE";
      itemId: number;
      projectId: number;
    };
    const project = projects.find((candidate) => candidate.id === props.projectId);
    if (!project) return;

    if (props.kind === "TASK") {
      const task = taskItems.find(
        (item) => item.project.id === props.projectId && item.task.id === props.itemId,
      )?.task;
      if (task) setSelection({ kind: "TASK", project, task });
      return;
    }
    const stage = stageItems.find(
      (item) => item.project.id === props.projectId && item.stage.id === props.itemId,
    )?.stage;
    if (stage) setSelection({ kind: "STAGE", project, stage });
  }

  function renderEvent(info: EventContentArg) {
    return (
      <div className="calendar-event-content">
        <span className="calendar-event-title">{info.event.title}</span>
        <span className="calendar-event-project">
          {String(info.event.extendedProps.projectName)}
        </span>
      </div>
    );
  }

  const initialView = window.matchMedia("(max-width: 720px)").matches
    ? "listMonth"
    : "dayGridMonth";

  return (
    <div className="page calendar-page">
      <div className="page-header calendar-page-header">
        <div>
          <h1>Calendar</h1>
          <p className="muted">Task deadlines and planned stage dates</p>
        </div>
      </div>

      <div className="calendar-filters">
        <label>
          Project
          <select value={projectFilter} onChange={(event) => setProjectFilter(event.target.value)}>
            <option value="ALL">All projects</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </label>
        <div className="calendar-type-filter" aria-label="Calendar item type">
          {(["ALL", "TASK", "STAGE"] as CalendarTypeFilter[]).map((value) => (
            <button
              key={value}
              type="button"
              className={typeFilter === value ? "active" : ""}
              onClick={() => setTypeFilter(value)}
            >
              {value === "ALL" ? "All" : value === "TASK" ? "Tasks" : "Stages"}
            </button>
          ))}
        </div>
        <div className="calendar-legend" aria-label="Calendar legend">
          <span><i className="legend-task" />Task deadline</span>
          <span><i className="legend-stage" />Stage range</span>
          <span><i className="legend-complete" />Completed</span>
        </div>
      </div>

      {loading && <p className="muted calendar-message">Loading calendar…</p>}
      {hasError && <p className="form-error calendar-message">Some calendar data could not be loaded.</p>}
      {!loading && !hasError && projects.length === 0 && (
        <p className="muted calendar-message">No projects available.</p>
      )}

      <div className="calendar-view">
        <FullCalendar
          plugins={[dayGridPlugin, listPlugin]}
          initialView={initialView}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,listMonth",
          }}
          buttonText={{ today: "Today", month: "Month", list: "Agenda" }}
          events={events}
          eventClick={handleEventClick}
          eventContent={renderEvent}
          height="auto"
          fixedWeekCount={false}
          dayMaxEvents={3}
          displayEventEnd
        />
      </div>

      <Modal
        open={selection != null}
        onClose={() => setSelection(null)}
        title={selection?.kind === "TASK" ? "Task deadline" : "Stage schedule"}
      >
        {selection && (
          <div className="calendar-detail">
            <div>
              <span>Project</span>
              <strong>{selection.project.name}</strong>
            </div>
            <div>
              <span>{selection.kind === "TASK" ? "Task" : "Stage"}</span>
              <strong>{selection.kind === "TASK" ? selection.task.title : selection.stage.name}</strong>
            </div>
            {selection.kind === "TASK" ? (
              <>
                <div>
                  <span>Due date</span>
                  <strong>{selection.task.dueDate ? formatDate(selection.task.dueDate) : "Not set"}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{TASK_STATUS_LABELS[selection.task.status]}</strong>
                </div>
                <div>
                  <span>Priority</span>
                  <strong>{selection.task.priority}</strong>
                </div>
              </>
            ) : (
              <>
                <div>
                  <span>Planned start</span>
                  <strong>
                    {selection.stage.plannedStartDate
                      ? formatDate(selection.stage.plannedStartDate)
                      : "Not set"}
                  </strong>
                </div>
                <div>
                  <span>Planned end</span>
                  <strong>
                    {selection.stage.plannedEndDate
                      ? formatDate(selection.stage.plannedEndDate)
                      : "Not set"}
                  </strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong>{STATUS_LABELS[selection.stage.status]}</strong>
                </div>
              </>
            )}
            <div className="form-actions calendar-detail-actions">
              <Link
                to={`/projects/${selection.project.id}`}
                className="button-primary"
                onClick={() => setSelection(null)}
              >
                Open project
              </Link>
              <button type="button" className="button-secondary" onClick={() => setSelection(null)}>
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
