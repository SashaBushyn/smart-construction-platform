package com.smartconstruction.ai.draft;

import com.fasterxml.jackson.annotation.JsonClassDescription;

import java.util.List;

// Структурована чернетка, яку повертає Claude і яку фронт показує на review
// перед фактичним створенням етапів/задач через task/project-service.
@JsonClassDescription("Structured construction plan extracted from the input")
public record AiDraft(
        List<DraftStage> stages,
        List<DraftTask> tasks
) {
}
