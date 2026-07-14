package com.smartconstruction.project.invitation;

public class InvitationNotFoundException extends RuntimeException {

    public InvitationNotFoundException() {
        super("Invitation is invalid or expired");
    }
}
