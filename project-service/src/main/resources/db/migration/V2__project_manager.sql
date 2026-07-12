-- Менеджер проєкту: користувач (з auth-service), відповідальний за проєкт.
-- MANAGER бачить проєкти, де manager_user_id = він; HEAD_MANAGER/ADMIN - усі.
-- Для існуючих проєктів ставимо manager = creator (created_by).
ALTER TABLE projects ADD COLUMN manager_user_id BIGINT;

UPDATE projects SET manager_user_id = created_by WHERE manager_user_id IS NULL;

ALTER TABLE projects ALTER COLUMN manager_user_id SET NOT NULL;

CREATE INDEX idx_projects_manager_user_id ON projects (manager_user_id);
