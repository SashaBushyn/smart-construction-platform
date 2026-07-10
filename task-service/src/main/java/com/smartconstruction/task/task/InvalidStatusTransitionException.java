package com.smartconstruction.task.task;

public class InvalidStatusTransitionException extends RuntimeException {

    public InvalidStatusTransitionException(TaskStatus from, TaskStatus to) {
        super("Cannot transition task status from " + from + " to " + to);
    }
}
