package com.smartconstruction.task.task;

public enum TaskStatus {
    TODO,
    IN_PROGRESS,
    DONE;

    // TODO <-> IN_PROGRESS в обидва боки (пауза/відновлення роботи), IN_PROGRESS -> DONE
    // вперед; DONE - термінальний стан, назад не повертаємось
    public boolean canTransitionTo(TaskStatus target) {
        return switch (this) {
            case TODO -> target == IN_PROGRESS;
            case IN_PROGRESS -> target == TODO || target == DONE;
            case DONE -> false;
        };
    }
}
