package com.smartconstruction.project.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record UpdateProjectRequest(
        @NotBlank String name,
        String address,
        String customerName,
        @NotNull ProjectStatus status
) {
}
