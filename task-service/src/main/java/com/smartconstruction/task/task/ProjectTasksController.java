package com.smartconstruction.task.task;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Окремий контролер, бо клас-рівневий @RequestMapping не можна "обійти" для одного методу:
// TaskController вже займає префікс /api/tasks, а цей ендпоінт живе під /api/projects/{projectId}/tasks
@RestController
@RequestMapping("/api/projects/{projectId}/tasks")
public class ProjectTasksController {

    private final TaskService taskService;

    public ProjectTasksController(TaskService taskService) {
        this.taskService = taskService;
    }

    @GetMapping
    public ResponseEntity<List<TaskResponse>> listByProject(@PathVariable Long projectId) {
        return ResponseEntity.ok(taskService.listByProject(projectId));
    }
}
