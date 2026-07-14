-- Записи витраченого часу (тайм-трекінг воркера). user_id - з auth-service (без FK).
CREATE TABLE time_logs
(
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT    NOT NULL,
    project_id BIGINT    NOT NULL,
    task_id    BIGINT,
    minutes    INT       NOT NULL CHECK (minutes > 0),
    work_date  DATE      NOT NULL,
    note       VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT now()
);

CREATE INDEX idx_time_logs_user_id ON time_logs (user_id);
CREATE INDEX idx_time_logs_user_date ON time_logs (user_id, work_date);
