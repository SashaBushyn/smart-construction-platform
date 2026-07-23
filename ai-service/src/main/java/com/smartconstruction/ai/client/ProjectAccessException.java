package com.smartconstruction.ai.client;

public class ProjectAccessException extends RuntimeException {

    public ProjectAccessException(Long projectId) {
        super("Project " + projectId + " was not found or is not accessible");
    }
}
