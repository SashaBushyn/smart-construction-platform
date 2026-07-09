package com.smartconstruction.project.project;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreateProjectRequest(
        @NotBlank String name,
        String address,
        String customerName,
        @NotNull ProjectStatus status,
        // тимчасово приймається з клієнта; з P2.4 витягуватиметься з JWT (auth-common) замість довіри до тіла запиту
        @NotNull Long createdBy
) {
}
