-- Workspace/company foundation. Billing and seat limits will be added later.
CREATE TABLE companies
(
    id         BIGSERIAL PRIMARY KEY,
    name       VARCHAR(255) NOT NULL,
    type       VARCHAR(30)  NOT NULL CHECK (type IN ('SELF_EMPLOYED', 'COMPANY')),
    created_by BIGINT,
    created_at TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE company_members
(
    id         BIGSERIAL PRIMARY KEY,
    company_id BIGINT      NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    user_id    BIGINT      NOT NULL,
    role       VARCHAR(20) NOT NULL CHECK (role IN ('OWNER', 'ADMIN', 'MANAGER', 'WORKER')),
    status     VARCHAR(20) NOT NULL CHECK (status IN ('ACTIVE', 'DISABLED')),
    created_at TIMESTAMP   NOT NULL DEFAULT now(),
    updated_at TIMESTAMP   NOT NULL DEFAULT now(),
    UNIQUE (company_id, user_id)
);

INSERT INTO companies (name, type, created_by)
VALUES ('Default Workspace', 'COMPANY', (SELECT MIN(created_by) FROM projects));

ALTER TABLE projects ADD COLUMN company_id BIGINT;

UPDATE projects
SET company_id = (SELECT id FROM companies WHERE name = 'Default Workspace' ORDER BY id LIMIT 1)
WHERE company_id IS NULL;

ALTER TABLE projects ALTER COLUMN company_id SET NOT NULL;
ALTER TABLE projects
    ADD CONSTRAINT fk_projects_company_id FOREIGN KEY (company_id) REFERENCES companies (id);

INSERT INTO company_members (company_id, user_id, role, status)
SELECT DISTINCT p.company_id, p.created_by, 'OWNER', 'ACTIVE'
FROM projects p
WHERE p.created_by IS NOT NULL
ON CONFLICT (company_id, user_id) DO NOTHING;

INSERT INTO company_members (company_id, user_id, role, status)
SELECT DISTINCT p.company_id, p.manager_user_id, 'MANAGER', 'ACTIVE'
FROM projects p
WHERE p.manager_user_id IS NOT NULL
ON CONFLICT (company_id, user_id) DO NOTHING;

INSERT INTO company_members (company_id, user_id, role, status)
SELECT DISTINCT p.company_id, pm.user_id, 'WORKER', 'ACTIVE'
FROM project_members pm
JOIN projects p ON p.id = pm.project_id
WHERE pm.user_id IS NOT NULL
ON CONFLICT (company_id, user_id) DO NOTHING;

CREATE INDEX idx_projects_company_id ON projects (company_id);
CREATE INDEX idx_company_members_company_id ON company_members (company_id);
CREATE INDEX idx_company_members_user_id ON company_members (user_id);
CREATE INDEX idx_company_members_status ON company_members (status);
