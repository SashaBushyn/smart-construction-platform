ALTER TABLE tasks
    ADD COLUMN completed_at TIMESTAMP;

UPDATE tasks
SET completed_at = updated_at
WHERE status = 'DONE';

CREATE INDEX idx_tasks_project_status_completed
    ON tasks (project_id, status, completed_at);
