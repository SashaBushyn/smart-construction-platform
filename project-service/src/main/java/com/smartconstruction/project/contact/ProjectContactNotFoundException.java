package com.smartconstruction.project.contact;

public class ProjectContactNotFoundException extends RuntimeException {

    public ProjectContactNotFoundException(Long contactId) {
        super("Project contact with id " + contactId + " was not found");
    }
}
