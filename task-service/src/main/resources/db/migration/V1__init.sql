-- project_id/stage_id/assignee_user_id навмисно без FK: project-service та auth-service
-- мають власні окремі бази даних, цілісність цих посилань перевіряється на рівні застосунку
-- (task-service робить REST-виклик до project-service перед створенням задачі, див. P3.3)
CREATE TABLE tasks
(
    id               BIGSERIAL PRIMARY KEY,
    project_id       BIGINT       NOT NULL,
    stage_id         BIGINT,
    title            VARCHAR(255) NOT NULL,
    description      TEXT,
    assignee_user_id BIGINT,
    status           VARCHAR(20)  NOT NULL CHECK (status IN ('TODO', 'IN_PROGRESS', 'DONE')),
    priority         VARCHAR(20)  NOT NULL CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    due_date         DATE,
    created_at       TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at       TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX idx_tasks_project_id ON tasks (project_id);
CREATE INDEX idx_tasks_stage_id ON tasks (stage_id);
CREATE INDEX idx_tasks_assignee_user_id ON tasks (assignee_user_id);
