package com.smartconstruction.project.contact;

public class ProjectContactForbiddenException extends RuntimeException {

    public ProjectContactForbiddenException() {
        super("You are not allowed to manage contacts for this project");
    }
}
