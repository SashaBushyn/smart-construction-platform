package com.smartconstruction.task.task;

public enum TaskStatus {
    TODO,
    IN_PROGRESS,
    DONE,
    CANCELED;

    // DONE is terminal. CANCELED can only be restored to TODO by a manager.
    public boolean canTransitionTo(TaskStatus target) {
        return switch (this) {
            case TODO -> target == IN_PROGRESS || target == CANCELED;
            case IN_PROGRESS -> target == TODO || target == DONE || target == CANCELED;
            case DONE -> false;
            case CANCELED -> target == TODO;
        };
    }
}
