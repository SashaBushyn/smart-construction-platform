CREATE TABLE project_contacts
(
    id           BIGSERIAL PRIMARY KEY,
    project_id   BIGINT       NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    name         VARCHAR(255) NOT NULL,
    company_name VARCHAR(255),
    email        VARCHAR(320) NOT NULL,
    phone        VARCHAR(50),
    contact_type VARCHAR(30)  NOT NULL
        CHECK (contact_type IN ('CLIENT', 'GENERAL_CONTRACTOR', 'BILLING', 'OTHER')),
    is_primary   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at   TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_contacts_project_id
    ON project_contacts (project_id);

CREATE UNIQUE INDEX uq_project_contacts_project_email
    ON project_contacts (project_id, lower(email));

CREATE UNIQUE INDEX uq_project_contacts_primary
    ON project_contacts (project_id)
    WHERE is_primary = TRUE;
