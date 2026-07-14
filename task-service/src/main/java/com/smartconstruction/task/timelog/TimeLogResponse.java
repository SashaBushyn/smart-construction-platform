package com.smartconstruction.task.timelog;

import java.time.Instant;
import java.time.LocalDate;

public record TimeLogResponse(
        Long id,
        Long userId,
        Long projectId,
        Long taskId,
        Integer minutes,
        LocalDate workDate,
        String note,
        Instant createdAt
) {
    public static TimeLogResponse from(TimeLog log) {
        return new TimeLogResponse(
                log.getId(),
                log.getUserId(),
                log.getProjectId(),
                log.getTaskId(),
                log.getMinutes(),
                log.getWorkDate(),
                log.getNote(),
                log.getCreatedAt()
        );
    }
}
