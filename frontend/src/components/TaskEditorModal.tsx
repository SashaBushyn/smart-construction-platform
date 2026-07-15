import { useEffect, useState, type FormEvent } from "react";
import { TASK_PRIORITIES, type Task, type TaskPriority } from "../api/tasks";
import type { Stage } from "../api/stages";
import type { ManagerOption } from "../api/users";
import { useAssignTask, useDeleteTask, useUpdateTask } from "../api/useTasks";
import { getApiErrorMessage } from "../lib/errors";
import { Modal } from "./Modal";

export function TaskEditorModal({
  task,
  projectId,
  stages,
  assignees = [],
  canAssign = false,
  onClose,
}: {
  task: Task | null;
  projectId: number;
  stages: Stage[];
  assignees?: ManagerOption[];
  canAssign?: boolean;
  onClose: () => void;
}) {
  const updateTask = useUpdateTask(projectId);
  const assignTask = useAssignTask(projectId);
  const deleteTask = useDeleteTask(projectId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [stageId, setStageId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("MEDIUM");
  const [dueDate, setDueDate] = useState("");
  const [assigneeUserId, setAssigneeUserId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!task) return;
    setTitle(task.title);
    setDescription(task.description ?? "");
    setStageId(task.stageId == null ? "" : String(task.stageId));
    setPriority(task.priority);
    setDueDate(task.dueDate ?? "");
    setAssigneeUserId(task.assigneeUserId == null ? "" : String(task.assigneeUserId));
    setError(null);
    setConfirmDelete(false);
  }, [task]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!task) return;
    setError(null);
    try {
      await updateTask.mutateAsync({
        taskId: task.id,
        input: {
          title: title.trim(),
          description: description.trim(),
          stageId: stageId ? Number(stageId) : null,
          priority,
          dueDate: dueDate || null,
        },
      });
      if (canAssign && assigneeUserId !== (task.assigneeUserId == null ? "" : String(task.assigneeUserId))) {
        await assignTask.mutateAsync({
          taskId: task.id,
          assigneeUserId: assigneeUserId ? Number(assigneeUserId) : null,
        });
      }
      onClose();
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update task"));
    }
  }

  async function handleDelete() {
    if (!task) return;
    setError(null);
    try {
      await deleteTask.mutateAsync(task.id);
      setConfirmDelete(false);
      onClose();
    } catch (err) {
      setConfirmDelete(false);
      setError(getApiErrorMessage(err, "Failed to delete task"));
    }
  }

  return (
    <>
      <Modal open={task != null && !confirmDelete} onClose={onClose} title="Edit task">
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Title
            <input value={title} onChange={(event) => setTitle(event.target.value)} required autoFocus />
          </label>
          <label>
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
            />
          </label>
          <label>
            Stage
            <select value={stageId} onChange={(event) => setStageId(event.target.value)}>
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
              value={priority}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
            >
              {TASK_PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          {canAssign && (
            <label>
              Assignee
              <select
                value={assigneeUserId}
                onChange={(event) => setAssigneeUserId(event.target.value)}
              >
                <option value="">Unassigned</option>
                {assignees.map((assignee) => (
                  <option key={assignee.id} value={assignee.id}>
                    {assignee.fullName}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Due date
            <input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="form-actions task-edit-actions">
            <button type="submit" disabled={updateTask.isPending || assignTask.isPending}>
              {updateTask.isPending || assignTask.isPending ? "Saving…" : "Save changes"}
            </button>
            <button type="button" className="button-secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="button-secondary button-danger task-edit-delete"
              onClick={() => setConfirmDelete(true)}
            >
              Delete
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete task"
      >
        <div className="form">
          <p>Delete “{task?.title}”? This cannot be undone.</p>
          <div className="form-actions">
            <button
              type="button"
              className="button-secondary button-danger"
              onClick={handleDelete}
              disabled={deleteTask.isPending}
            >
              {deleteTask.isPending ? "Deleting…" : "Delete"}
            </button>
            <button
              type="button"
              className="button-secondary"
              onClick={() => setConfirmDelete(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
