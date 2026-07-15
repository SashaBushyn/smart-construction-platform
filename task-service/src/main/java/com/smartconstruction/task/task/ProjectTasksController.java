package com.smartconstruction.task.task;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Окремий контролер, бо клас-рівневий @RequestMapping не можна "обійти" для одного методу:
// TaskController вже займає префікс /api/tasks, а цей ендпоінт живе під /api/projects/{projectId}/tasks
@RestController
@RequestMapping("/api/projects/{projectId}/tasks")
@Validated
public class ProjectTasksController {

    private final TaskService taskService;

    public ProjectTasksController(TaskService taskService) {
        this.taskService = taskService;
    }

    // completedWithinDays (опційно): повертати завершені задачі лише за останні N днів
    // (активні - завжди всі). Без параметра - усі задачі (напр. канбан менеджера).
    @GetMapping
    public ResponseEntity<List<TaskResponse>> listByProject(
            @PathVariable Long projectId,
            @RequestParam(required = false) @Min(1) @Max(365) Integer completedWithinDays
    ) {
        return ResponseEntity.ok(taskService.listByProject(projectId, completedWithinDays));
    }
}
