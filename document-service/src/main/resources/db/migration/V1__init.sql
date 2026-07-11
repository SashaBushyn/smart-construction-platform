-- project_id/task_id/uploaded_by без FK: project-service, task-service та auth-service
-- мають власні окремі бази даних. document-service зберігає лише метадані;
-- самі файли лежать у MinIO під ключем storage_key.
CREATE TABLE documents
(
    id          BIGSERIAL PRIMARY KEY,
    project_id  BIGINT       NOT NULL,
    task_id     BIGINT,
    file_name   VARCHAR(255) NOT NULL,
    mime_type   VARCHAR(255),
    size_bytes  BIGINT       NOT NULL,
    storage_key VARCHAR(512) NOT NULL UNIQUE,
    uploaded_by BIGINT       NOT NULL,
    uploaded_at TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE INDEX idx_documents_project_id ON documents (project_id);
CREATE INDEX idx_documents_task_id ON documents (task_id);
