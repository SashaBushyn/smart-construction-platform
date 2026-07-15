package com.smartconstruction.task.task;

import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import com.smartconstruction.task.client.ProjectServiceClient;
import com.smartconstruction.task.event.TaskEventPublisher;
import com.smartconstruction.task.event.TaskStatusChangedEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class TaskService {

    private final TaskRepository taskRepository;
    private final ProjectServiceClient projectServiceClient;
    private final TaskEventPublisher taskEventPublisher;

    public TaskService(
            TaskRepository taskRepository,
            ProjectServiceClient projectServiceClient,
            TaskEventPublisher taskEventPublisher
    ) {
        this.taskRepository = taskRepository;
        this.projectServiceClient = projectServiceClient;
        this.taskEventPublisher = taskEventPublisher;
    }

    @Transactional
    public TaskResponse create(CreateTaskRequest request, AuthenticatedUser currentUser) {
        projectServiceClient.verifyProjectExists(request.projectId());
        if (currentUser.role() == Role.WORKER) {
            projectServiceClient.verifyProjectMember(request.projectId(), currentUser.userId());
            if (request.assigneeUserId() != null
                    && !currentUser.userId().equals(request.assigneeUserId())) {
                throw new TaskForbiddenException("Workers can only assign new tasks to themselves");
            }
        }
        if (request.stageId() != null) {
            projectServiceClient.verifyStageExists(request.projectId(), request.stageId());
        }
        if (request.assigneeUserId() != null) {
            projectServiceClient.verifyProjectMember(request.projectId(), request.assigneeUserId());
        }

        Task task = new Task(
                request.projectId(),
                request.stageId(),
                request.title(),
                request.description(),
                request.assigneeUserId(),
                currentUser.userId(),
                request.priority(),
                request.dueDate()
        );

        return TaskResponse.from(taskRepository.save(task));
    }

    @Transactional(readOnly = true)
    public TaskResponse getById(Long id) {
        return TaskResponse.from(findOrThrow(id));
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> list() {
        return taskRepository.findAll().stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> listByProject(Long projectId, Integer completedWithinDays) {
        List<Task> tasks;
        if (completedWithinDays == null) {
            tasks = taskRepository.findByProjectIdOrderByCreatedAtAsc(projectId);
        } else {
            Instant cutoff = Instant.now().minus(completedWithinDays, ChronoUnit.DAYS);
            tasks = taskRepository.findActiveOrCompletedSince(
                    projectId,
                    TaskStatus.DONE,
                    TaskStatus.CANCELED,
                    cutoff
            );
        }
        return tasks.stream().map(TaskResponse::from).toList();
    }

    @Transactional(readOnly = true)
    public TaskCountResponse countByProject(Long projectId) {
        long todo = 0;
        long inProgress = 0;
        long done = 0;
        for (TaskStatusCount c : taskRepository.countGroupedByStatus(projectId)) {
            switch (c.getStatus()) {
                case TODO -> todo = c.getCount();
                case IN_PROGRESS -> inProgress = c.getCount();
                case DONE -> done = c.getCount();
                case CANCELED -> {
                    // Canceled work is excluded from worker progress totals.
                }
            }
        }
        return new TaskCountResponse(todo + inProgress + done, todo, inProgress, done);
    }

    @Transactional
    public TaskResponse update(Long id, UpdateTaskRequest request, AuthenticatedUser currentUser) {
        Task task = findOrThrow(id);
        assertAuthorOrManager(task, currentUser);
        if (request.stageId() != null) {
            projectServiceClient.verifyStageExists(task.getProjectId(), request.stageId());
        }
        task.setTitle(request.title());
        task.setDescription(request.description());
        task.setStageId(request.stageId());
        task.setPriority(request.priority() != null ? request.priority() : task.getPriority());
        task.setDueDate(request.dueDate());

        return TaskResponse.from(taskRepository.saveAndFlush(task));
    }

    @Transactional
    public TaskResponse updateStatus(Long id, UpdateTaskStatusRequest request, AuthenticatedUser currentUser) {
        Task task = findOrThrow(id);
        TaskStatus oldStatus = task.getStatus();
        // WORKER може міняти статус лише задач, призначених на нього
        if (currentUser.role() == Role.WORKER) {
            if (request.status() == TaskStatus.CANCELED || oldStatus == TaskStatus.CANCELED) {
                throw new TaskForbiddenException("Only a manager can cancel or restore a task");
            }
            if (!currentUser.userId().equals(task.getAssigneeUserId())) {
                throw new TaskForbiddenException("You can only update the status of tasks assigned to you");
            }
        }
        if (!oldStatus.canTransitionTo(request.status())) {
            throw new InvalidStatusTransitionException(oldStatus, request.status());
        }
        task.setStatus(request.status());
        Task saved = taskRepository.saveAndFlush(task);

        taskEventPublisher.publishStatusChanged(new TaskStatusChangedEvent(
                saved.getId(),
                saved.getProjectId(),
                saved.getStageId(),
                oldStatus.name(),
                saved.getStatus().name(),
                saved.getAssigneeUserId(),
                Instant.now()
        ));

        return TaskResponse.from(saved);
    }

    // Бінарне завершення (чек-лист воркера): completed=true → DONE, false → TODO.
    // Навмисно в обхід тристанової машини (Варіант A); IN_PROGRESS лишається для канбану.
    // Задачу виконує команда, тож завершити може будь-який учасник проєкту (не лише assignee).
    @Transactional
    public TaskResponse setComplete(Long id, boolean completed, AuthenticatedUser currentUser) {
        Task task = findOrThrow(id);
        if (currentUser.role() == Role.WORKER) {
            projectServiceClient.verifyProjectMember(task.getProjectId(), currentUser.userId());
        }
        TaskStatus oldStatus = task.getStatus();
        TaskStatus newStatus = completed ? TaskStatus.DONE : TaskStatus.TODO;
        if (oldStatus == TaskStatus.CANCELED) {
            throw new InvalidStatusTransitionException(oldStatus, newStatus);
        }
        if (oldStatus == newStatus) {
            return TaskResponse.from(task);
        }
        task.setStatus(newStatus);
        Task saved = taskRepository.saveAndFlush(task);

        taskEventPublisher.publishStatusChanged(new TaskStatusChangedEvent(
                saved.getId(),
                saved.getProjectId(),
                saved.getStageId(),
                oldStatus.name(),
                saved.getStatus().name(),
                saved.getAssigneeUserId(),
                Instant.now()
        ));

        return TaskResponse.from(saved);
    }

    @Transactional
    public TaskResponse assign(Long id, AssignTaskRequest request, AuthenticatedUser currentUser) {
        Task task = findOrThrow(id);
        if (currentUser.role() == Role.WORKER) {
            if (request.assigneeUserId() == null
                    || !currentUser.userId().equals(request.assigneeUserId())) {
                throw new TaskForbiddenException("Workers can only assign tasks to themselves");
            }
            if (task.getAssigneeUserId() != null
                    && !currentUser.userId().equals(task.getAssigneeUserId())) {
                throw new TaskForbiddenException("Workers can only take unassigned tasks");
            }
        }
        if (request.assigneeUserId() != null) {
            projectServiceClient.verifyProjectMember(task.getProjectId(), request.assigneeUserId());
        }
        task.setAssigneeUserId(request.assigneeUserId());

        return TaskResponse.from(taskRepository.saveAndFlush(task));
    }

    @Transactional
    public void delete(Long id, AuthenticatedUser currentUser) {
        Task task = findOrThrow(id);
        assertAuthorOrManager(task, currentUser);
        taskRepository.delete(task);
    }

    private void assertAuthorOrManager(Task task, AuthenticatedUser currentUser) {
        if (currentUser.role() == Role.ADMIN
                || currentUser.role() == Role.HEAD_MANAGER
                || currentUser.role() == Role.MANAGER) {
            projectServiceClient.verifyProjectExists(task.getProjectId());
            return;
        }
        if (currentUser.role() == Role.WORKER
                && currentUser.userId().equals(task.getCreatedByUserId())) {
            projectServiceClient.verifyProjectMember(task.getProjectId(), currentUser.userId());
            return;
        }
        throw new TaskForbiddenException("Only the task author or a manager can change this task");
    }

    private Task findOrThrow(Long id) {
        return taskRepository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }
}
