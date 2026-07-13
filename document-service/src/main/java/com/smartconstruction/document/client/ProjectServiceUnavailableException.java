package com.smartconstruction.document.client;

// project-service недоступний під час перевірки членства (→ 503).
public class ProjectServiceUnavailableException extends RuntimeException {
    public ProjectServiceUnavailableException(Throwable cause) {
        super("Project service is unavailable", cause);
    }
}
