package com.smartconstruction.task.task;

import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import com.smartconstruction.task.client.ProjectServiceClient;
import com.smartconstruction.task.event.TaskEventPublisher;
import com.smartconstruction.task.event.TaskStatusChangedEvent;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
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
    public TaskResponse create(CreateTaskRequest request) {
        projectServiceClient.verifyProjectExists(request.projectId());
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
    public List<TaskResponse> listByProject(Long projectId) {
        return taskRepository.findByProjectIdOrderByCreatedAtAsc(projectId).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional
    public TaskResponse update(Long id, UpdateTaskRequest request) {
        Task task = findOrThrow(id);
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
        // WORKER може міняти статус лише задач, призначених на нього
        if (currentUser.role() == Role.WORKER
                && !currentUser.userId().equals(task.getAssigneeUserId())) {
            throw new TaskForbiddenException("You can only update the status of tasks assigned to you");
        }
        TaskStatus oldStatus = task.getStatus();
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
            if (!currentUser.userId().equals(request.assigneeUserId())) {
                throw new TaskForbiddenException("Workers can only assign tasks to themselves");
            }
            if (task.getAssigneeUserId() != null
                    && !currentUser.userId().equals(task.getAssigneeUserId())) {
                throw new TaskForbiddenException("Workers can only take unassigned tasks");
            }
        }
        projectServiceClient.verifyProjectMember(task.getProjectId(), request.assigneeUserId());
        task.setAssigneeUserId(request.assigneeUserId());

        return TaskResponse.from(taskRepository.saveAndFlush(task));
    }

    @Transactional
    public void delete(Long id) {
        if (!taskRepository.existsById(id)) {
            throw new TaskNotFoundException(id);
        }
        taskRepository.deleteById(id);
    }

    private Task findOrThrow(Long id) {
        return taskRepository.findById(id).orElseThrow(() -> new TaskNotFoundException(id));
    }
}
