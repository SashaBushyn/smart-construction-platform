package com.smartconstruction.project.contact;

public class ProjectContactConflictException extends RuntimeException {

    public ProjectContactConflictException(String email) {
        super("A contact with email " + email + " already exists in this project");
    }
}
