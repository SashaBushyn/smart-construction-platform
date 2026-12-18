package com.smartconstruction.task.task;

import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.Role;
import com.smartconstruction.task.client.ProjectServiceClient;
import com.smartconstruction.task.event.TaskEventPublisher;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ProjectServiceClient projectServiceClient;
    @Mock
    private TaskEventPublisher taskEventPublisher;

    private TaskService service;

    @BeforeEach
    void setUp() {
        service = new TaskService(taskRepository, projectServiceClient, taskEventPublisher);
    }

    private Task task(Long assignee, Long author, TaskStatus status) {
        Task t = new Task(10L, null, "Title", "desc", assignee, author, TaskPriority.MEDIUM, null);
        t.setStatus(status);
        return t;
    }

    private AuthenticatedUser worker(long id) {
        return new AuthenticatedUser(id, "w@example.dev", "Worker", Role.WORKER);
    }

    private AuthenticatedUser manager(long id) {
        return new AuthenticatedUser(id, "m@example.dev", "Manager", Role.MANAGER);
    }

    // ---- updateStatus ----

    @Test
    void updateStatus_workerNotAssignee_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(99L, 99L, TaskStatus.TODO)));
        assertThatThrownBy(() -> service.updateStatus(
                1L, new UpdateTaskStatusRequest(TaskStatus.IN_PROGRESS), worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
        verify(taskRepository, never()).saveAndFlush(any());
    }

    @Test
    void updateStatus_workerCancel_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(1L, 1L, TaskStatus.IN_PROGRESS)));
        assertThatThrownBy(() -> service.updateStatus(
                1L, new UpdateTaskStatusRequest(TaskStatus.CANCELED), worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
    }

    @Test
    void updateStatus_managerValidTransition_savesAndPublishes() {
        Task task = task(null, 5L, TaskStatus.TODO);
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task));
        when(taskRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        service.updateStatus(1L, new UpdateTaskStatusRequest(TaskStatus.IN_PROGRESS), manager(5));

        assertThat(task.getStatus()).isEqualTo(TaskStatus.IN_PROGRESS);
        verify(taskEventPublisher).publishStatusChanged(any());
    }

    @Test
    void updateStatus_invalidTransition_throws() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(null, 5L, TaskStatus.DONE)));
        assertThatThrownBy(() -> service.updateStatus(
                1L, new UpdateTaskStatusRequest(TaskStatus.TODO), manager(5)))
                .isInstanceOf(InvalidStatusTransitionException.class);
        verify(taskRepository, never()).saveAndFlush(any());
    }

    // ---- update (edit) author-or-manager ----

    @Test
    void update_workerNotAuthor_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(null, 99L, TaskStatus.TODO)));
        assertThatThrownBy(() -> service.update(
                1L, new UpdateTaskRequest("New", null, null, null, null), worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
    }

    @Test
    void update_workerAuthor_isAllowed() {
        Task task = task(null, 1L, TaskStatus.TODO);
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task));
        when(taskRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        service.update(1L, new UpdateTaskRequest("New title", null, null, null, null), worker(1));

        assertThat(task.getTitle()).isEqualTo("New title");
    }

    // ---- delete ----

    @Test
    void delete_workerNotAuthor_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(null, 99L, TaskStatus.TODO)));
        assertThatThrownBy(() -> service.delete(1L, worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
        verify(taskRepository, never()).delete(any());
    }

    // ---- assign ----

    @Test
    void assign_workerToSomeoneElse_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(null, 5L, TaskStatus.TODO)));
        assertThatThrownBy(() -> service.assign(1L, new AssignTaskRequest(99L), worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
    }

    @Test
    void assign_workerTakesUnassignedToSelf_isAllowed() {
        Task task = task(null, 5L, TaskStatus.TODO);
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task));
        when(taskRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        service.assign(1L, new AssignTaskRequest(1L), worker(1));

        assertThat(task.getAssigneeUserId()).isEqualTo(1L);
    }

    @Test
    void assign_workerTakesTaskAssignedToOther_isForbidden() {
        when(taskRepository.findById(anyLong())).thenReturn(Optional.of(task(99L, 5L, TaskStatus.TODO)));
        assertThatThrownBy(() -> service.assign(1L, new AssignTaskRequest(1L), worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
    }

    // ---- create ----

    @Test
    void create_workerAssignsToSomeoneElse_isForbidden() {
        CreateTaskRequest request = new CreateTaskRequest(
                10L, null, "Title", "desc", 99L, TaskPriority.MEDIUM, null);
        assertThatThrownBy(() -> service.create(request, worker(1)))
                .isInstanceOf(TaskForbiddenException.class);
        verify(taskRepository, never()).save(any());
    }
}
