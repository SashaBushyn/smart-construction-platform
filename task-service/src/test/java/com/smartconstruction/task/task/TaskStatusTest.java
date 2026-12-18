package com.smartconstruction.task.task;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TaskStatusTest {

    @Test
    void todoCanStartOrCancel() {
        assertThat(TaskStatus.TODO.canTransitionTo(TaskStatus.IN_PROGRESS)).isTrue();
        assertThat(TaskStatus.TODO.canTransitionTo(TaskStatus.CANCELED)).isTrue();
        assertThat(TaskStatus.TODO.canTransitionTo(TaskStatus.DONE)).isFalse();
        assertThat(TaskStatus.TODO.canTransitionTo(TaskStatus.TODO)).isFalse();
    }

    @Test
    void inProgressCanReopenCompleteOrCancel() {
        assertThat(TaskStatus.IN_PROGRESS.canTransitionTo(TaskStatus.TODO)).isTrue();
        assertThat(TaskStatus.IN_PROGRESS.canTransitionTo(TaskStatus.DONE)).isTrue();
        assertThat(TaskStatus.IN_PROGRESS.canTransitionTo(TaskStatus.CANCELED)).isTrue();
        assertThat(TaskStatus.IN_PROGRESS.canTransitionTo(TaskStatus.IN_PROGRESS)).isFalse();
    }

    @Test
    void doneIsTerminal() {
        for (TaskStatus target : TaskStatus.values()) {
            assertThat(TaskStatus.DONE.canTransitionTo(target)).isFalse();
        }
    }

    @Test
    void canceledOnlyRestoresToTodo() {
        assertThat(TaskStatus.CANCELED.canTransitionTo(TaskStatus.TODO)).isTrue();
        assertThat(TaskStatus.CANCELED.canTransitionTo(TaskStatus.IN_PROGRESS)).isFalse();
        assertThat(TaskStatus.CANCELED.canTransitionTo(TaskStatus.DONE)).isFalse();
        assertThat(TaskStatus.CANCELED.canTransitionTo(TaskStatus.CANCELED)).isFalse();
    }
}
