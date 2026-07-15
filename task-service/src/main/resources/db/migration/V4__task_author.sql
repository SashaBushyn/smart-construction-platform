ALTER TABLE tasks
    ADD COLUMN created_by_user_id BIGINT NOT NULL DEFAULT 0;

ALTER TABLE tasks
    ALTER COLUMN created_by_user_id DROP DEFAULT;

CREATE INDEX idx_tasks_created_by_user_id ON tasks (created_by_user_id);
