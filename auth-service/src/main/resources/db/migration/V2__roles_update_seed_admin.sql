-- Оновлення рольової моделі:
--   FOREMAN    -> MANAGER
--   CONTRACTOR -> WORKER
--   + нова роль HEAD_MANAGER
--   CUSTOMER, ADMIN лишаються.

ALTER TABLE users DROP CONSTRAINT users_role_check;

UPDATE users SET role = 'MANAGER' WHERE role = 'FOREMAN';
UPDATE users SET role = 'WORKER' WHERE role = 'CONTRACTOR';

ALTER TABLE users ADD CONSTRAINT users_role_check
    CHECK (role IN ('ADMIN', 'HEAD_MANAGER', 'MANAGER', 'WORKER', 'CUSTOMER'));
