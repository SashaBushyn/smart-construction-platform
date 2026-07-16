package com.smartconstruction.ai.draft;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

// Один запропонований етап. name зберігає мову введення (укр/англ).
public record DraftStage(
        @JsonPropertyDescription("Short stage name in the same language as the input")
        String name
) {
}
