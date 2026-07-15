ALTER TABLE tasks
    DROP CONSTRAINT tasks_status_check;

ALTER TABLE tasks
    ADD CONSTRAINT tasks_status_check
        CHECK (status IN ('TODO', 'IN_PROGRESS', 'DONE', 'CANCELED'));
