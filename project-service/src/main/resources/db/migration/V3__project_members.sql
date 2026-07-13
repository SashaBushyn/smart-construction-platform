-- Учасники проєкту: користувачі (зокрема WORKER), призначені на проєкт.
-- Дає видимість WORKER (бачить проєкти, де він member). user_id - з auth-service (без FK).
CREATE TABLE project_members
(
    id         BIGSERIAL PRIMARY KEY,
    project_id BIGINT    NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    user_id    BIGINT    NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT now(),
    UNIQUE (project_id, user_id)
);

CREATE INDEX idx_project_members_project_id ON project_members (project_id);
CREATE INDEX idx_project_members_user_id ON project_members (user_id);
