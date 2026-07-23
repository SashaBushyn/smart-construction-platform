package com.smartconstruction.ai.client;

public class ProjectServiceUnavailableException extends RuntimeException {

    public ProjectServiceUnavailableException(Throwable cause) {
        super("Project service is temporarily unavailable", cause);
    }
}
