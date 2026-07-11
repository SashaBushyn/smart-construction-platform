-- user_id без FK: користувачі живуть в auth-service (окрема БД).
-- payload зберігає сирий JSON події для довідки/аудиту.
CREATE TABLE notifications
(
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT,
    type       VARCHAR(50)  NOT NULL,
    payload    TEXT,
    channel    VARCHAR(20)  NOT NULL DEFAULT 'IN_APP' CHECK (channel IN ('IN_APP', 'EMAIL', 'WEBSOCKET')),
    status     VARCHAR(20)  NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'SENT', 'FAILED')),
    created_at TIMESTAMP    NOT NULL DEFAULT now(),
    sent_at    TIMESTAMP
);

CREATE INDEX idx_notifications_user_id ON notifications (user_id);
