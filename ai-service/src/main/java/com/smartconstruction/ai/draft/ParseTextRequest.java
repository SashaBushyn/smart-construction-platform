package com.smartconstruction.ai.draft;

import jakarta.validation.constraints.NotBlank;

import java.util.List;

// Тіло запиту для надиктованого тексту. existingStages — назви наявних етапів
// проєкту (фронт має їх під рукою), щоб Claude перевикористовував їх, а не плодив дублі.
public record ParseTextRequest(
        @NotBlank String transcript,
        List<String> existingStages
) {
}
