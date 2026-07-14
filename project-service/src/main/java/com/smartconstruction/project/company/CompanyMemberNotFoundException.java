package com.smartconstruction.project.company;

public class CompanyMemberNotFoundException extends RuntimeException {

    public CompanyMemberNotFoundException(Long userId) {
        super("Company member " + userId + " was not found");
    }
}
