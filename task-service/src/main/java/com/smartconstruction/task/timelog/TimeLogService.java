package com.smartconstruction.task.timelog;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

@Service
public class TimeLogService {

    private final TimeLogRepository timeLogRepository;

    public TimeLogService(TimeLogRepository timeLogRepository) {
        this.timeLogRepository = timeLogRepository;
    }

    @Transactional
    public TimeLogResponse log(Long userId, LogTimeRequest request) {
        LocalDate date = request.workDate() != null ? request.workDate() : LocalDate.now();
        TimeLog log = new TimeLog(
                userId,
                request.projectId(),
                request.taskId(),
                request.minutes(),
                date,
                request.note()
        );
        return TimeLogResponse.from(timeLogRepository.save(log));
    }

    @Transactional(readOnly = true)
    public TimeSummaryResponse summary(Long userId) {
        LocalDate today = LocalDate.now();
        LocalDate weekStart = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate monthStart = today.withDayOfMonth(1);
        return new TimeSummaryResponse(
                timeLogRepository.sumMinutes(userId, today, today),
                timeLogRepository.sumMinutes(userId, weekStart, today),
                timeLogRepository.sumMinutes(userId, monthStart, today)
        );
    }

    @Transactional(readOnly = true)
    public List<TimeLogResponse> recent(Long userId) {
        return timeLogRepository.findTop20ByUserIdOrderByWorkDateDescCreatedAtDesc(userId).stream()
                .map(TimeLogResponse::from)
                .toList();
    }
}
