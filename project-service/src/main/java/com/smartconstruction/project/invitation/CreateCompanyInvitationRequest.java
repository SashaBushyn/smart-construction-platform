package com.smartconstruction.project.invitation;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateCompanyInvitationRequest(
        @NotBlank @Email @Size(max = 320) String email,
        Long projectId
) {
}
