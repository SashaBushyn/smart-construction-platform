CREATE TABLE invitations
(
    id          BIGSERIAL PRIMARY KEY,
    token_hash  VARCHAR(64)  NOT NULL UNIQUE,
    email       VARCHAR(320) NOT NULL,
    company_id  BIGINT       NOT NULL REFERENCES companies (id) ON DELETE CASCADE,
    project_id  BIGINT       REFERENCES projects (id) ON DELETE CASCADE,
    invited_by  BIGINT       NOT NULL,
    status      VARCHAR(20)  NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REVOKED')),
    expires_at  TIMESTAMPTZ  NOT NULL,
    accepted_by BIGINT,
    accepted_at TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_invitations_company_id ON invitations (company_id);
CREATE INDEX idx_invitations_project_id ON invitations (project_id);
CREATE INDEX idx_invitations_email ON invitations (lower(email));
CREATE INDEX idx_invitations_status_expires ON invitations (status, expires_at);
