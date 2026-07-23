package com.smartconstruction.ai.draft;

import jakarta.validation.constraints.NotBlank;

// Тіло запиту для надиктованого тексту. Project і existing stages визначаються
// сервером із projectId у path, а не приймаються від клієнта.
public record ParseTextRequest(
        @NotBlank String transcript
) {
}
