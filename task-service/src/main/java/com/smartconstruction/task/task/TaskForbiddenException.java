package com.smartconstruction.task.task;

// Кидається, коли користувач не має права на дію із задачею (→ 403).
public class TaskForbiddenException extends RuntimeException {
    public TaskForbiddenException(String message) {
        super(message);
    }
}
