package com.smartconstruction.ai.draft;

import com.fasterxml.jackson.annotation.JsonPropertyDescription;

// Одна запропонована задача. priority — рядок LOW/MEDIUM/HIGH/URGENT (нормалізується
// на сервері); stage — назва етапу, до якого належить задача ("" якщо без етапу).
public record DraftTask(
        @JsonPropertyDescription("Concise task title in the same language as the input")
        String title,
        @JsonPropertyDescription("Optional one-sentence detail, or empty string")
        String description,
        @JsonPropertyDescription("One of: LOW, MEDIUM, HIGH, URGENT")
        String priority,
        @JsonPropertyDescription("Name of the stage this task belongs to, or empty string")
        String stage
) {
}
