package com.smartconstruction.project.invitation;

public record CreatedInvitationResponse(
        InvitationResponse invitation,
        String token
) {
}
