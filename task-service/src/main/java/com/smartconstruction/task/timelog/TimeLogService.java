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
                request.note().trim()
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

    @Transactional(readOnly = true)
    public List<TimeLogResponse> today(Long userId) {
        return timeLogRepository.findByUserIdAndWorkDateOrderByCreatedAtDesc(userId, LocalDate.now()).stream()
                .map(TimeLogResponse::from)
                .toList();
    }

    @Transactional
    public TimeLogResponse updateToday(Long id, Long userId, UpdateTimeLogRequest request) {
        TimeLog log = findOwnedToday(id, userId);
        log.updateMinutes(request.minutes());
        return TimeLogResponse.from(timeLogRepository.save(log));
    }

    @Transactional
    public void deleteToday(Long id, Long userId) {
        timeLogRepository.delete(findOwnedToday(id, userId));
    }

    private TimeLog findOwnedToday(Long id, Long userId) {
        TimeLog log = timeLogRepository.findById(id)
                .filter(candidate -> candidate.getUserId().equals(userId))
                .orElseThrow(() -> new TimeLogNotFoundException(id));
        if (!log.getWorkDate().equals(LocalDate.now())) {
            throw new InvalidTimeLogCorrectionException("Only today's time entries can be changed");
        }
        return log;
    }
}
