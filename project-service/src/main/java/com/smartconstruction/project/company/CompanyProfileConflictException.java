package com.smartconstruction.project.company;

public class CompanyProfileConflictException extends RuntimeException {

    public CompanyProfileConflictException() {
        super("A user with this email already exists");
    }
}
