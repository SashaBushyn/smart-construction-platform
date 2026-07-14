package com.smartconstruction.auth.auth;

public class InvalidInvitationException extends RuntimeException {

    public InvalidInvitationException() {
        super("Invitation is invalid, expired, or issued for another email address");
    }
}
