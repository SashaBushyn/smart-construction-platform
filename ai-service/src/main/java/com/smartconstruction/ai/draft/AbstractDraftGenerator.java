package com.smartconstruction.ai.draft;

import java.util.List;
import java.util.Set;

// Спільна логіка провайдерів: єдиний системний промпт, підказка про наявні етапи
// та нормалізація відповіді (валідні пріоритети, відкидання порожніх рядків).
public abstract class AbstractDraftGenerator implements DraftGenerator {

    protected static final String SYSTEM_PROMPT = """
            You are an assistant inside a construction project management app.
            Extract a structured construction plan (STAGES and TASKS) from the user's input.
            The input is either a site manager's dictation, or a photo of a construction site,
            whiteboard, or handwritten notes.

            Rules:
            - Return construction STAGES (phases like "Foundation", "Roofing") and concrete TASKS.
            - Each task may belong to a stage (by its name) or to none (empty string).
            - Reuse the provided existing stage names verbatim when a task fits them; only invent
              a new stage when none of the existing ones fits.
            - priority must be exactly one of: LOW, MEDIUM, HIGH, URGENT. Use MEDIUM when unclear.
            - Keep titles concise and written in the SAME LANGUAGE as the input.
            - Do not invent work that is not implied by the input. If nothing actionable is
              present, return empty lists.
            """;

    protected static final String IMAGE_USER_TEXT =
            "Extract the construction stages and tasks visible in this photo.";

    // Дозволені пріоритети; усе інше нормалізуємо до MEDIUM.
    private static final Set<String> PRIORITIES = Set.of("LOW", "MEDIUM", "HIGH", "URGENT");

    protected String existingStagesLine(List<String> existingStages) {
        if (existingStages == null || existingStages.isEmpty()) {
            return "";
        }
        return "Existing stage names (reuse when applicable): "
                + String.join(", ", existingStages) + "\n\n";
    }

    // Приводимо пріоритети до валідних значень і відкидаємо порожні задачі/етапи.
    protected AiDraft normalize(AiDraft draft) {
        List<DraftStage> stages = (draft.stages() == null ? List.<DraftStage>of() : draft.stages())
                .stream()
                .filter(stage -> stage.name() != null && !stage.name().isBlank())
                .toList();

        List<DraftTask> tasks = (draft.tasks() == null ? List.<DraftTask>of() : draft.tasks())
                .stream()
                .filter(task -> task.title() != null && !task.title().isBlank())
                .map(task -> new DraftTask(
                        task.title().trim(),
                        task.description() == null ? "" : task.description().trim(),
                        normalizePriority(task.priority()),
                        task.stage() == null ? "" : task.stage().trim()
                ))
                .toList();

        return new AiDraft(stages, tasks);
    }

    private String normalizePriority(String priority) {
        if (priority == null) {
            return "MEDIUM";
        }
        String upper = priority.trim().toUpperCase();
        return PRIORITIES.contains(upper) ? upper : "MEDIUM";
    }
}
