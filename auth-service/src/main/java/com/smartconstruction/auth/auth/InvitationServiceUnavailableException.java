package com.smartconstruction.auth.auth;

public class InvitationServiceUnavailableException extends RuntimeException {

    public InvitationServiceUnavailableException(Throwable cause) {
        super("Invitation service is temporarily unavailable", cause);
    }
}
