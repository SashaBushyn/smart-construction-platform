package com.smartconstruction.project.member;

public class InvalidCompanyMemberException extends RuntimeException {

    public InvalidCompanyMemberException(Long userId) {
        super("Worker " + userId + " does not belong to this company");
    }
}
