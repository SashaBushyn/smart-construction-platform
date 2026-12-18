package com.smartconstruction.project.contact;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ProjectContactRequest(
        @NotBlank @Size(max = 255) String name,
        @Size(max = 255) String companyName,
        @NotBlank @Email @Size(max = 320) String email,
        @Size(max = 50) String phone,
        @NotNull ProjectContactType type,
        boolean primary
) {
}
