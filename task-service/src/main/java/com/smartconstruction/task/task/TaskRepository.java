package com.smartconstruction.task.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    List<Task> findByProjectIdOrderByCreatedAtAsc(Long projectId);

    // Active tasks + recently completed tasks. Canceled tasks are not part of the worker checklist.
    @Query("select t from Task t where t.projectId = :projectId "
            + "and t.status <> :canceledStatus "
            + "and (t.status <> :doneStatus or t.completedAt >= :completedSince) "
            + "order by t.createdAt asc")
    List<Task> findActiveOrCompletedSince(@Param("projectId") Long projectId,
                                          @Param("doneStatus") TaskStatus doneStatus,
                                          @Param("canceledStatus") TaskStatus canceledStatus,
                                          @Param("completedSince") Instant completedSince);

    @Query("select t.status as status, count(t) as count from Task t "
            + "where t.projectId = :projectId group by t.status")
    List<TaskStatusCount> countGroupedByStatus(@Param("projectId") Long projectId);
}
