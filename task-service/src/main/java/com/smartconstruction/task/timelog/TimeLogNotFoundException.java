package com.smartconstruction.task.timelog;

public class TimeLogNotFoundException extends RuntimeException {

    public TimeLogNotFoundException(Long id) {
        super("Time log with id " + id + " not found");
    }
}
