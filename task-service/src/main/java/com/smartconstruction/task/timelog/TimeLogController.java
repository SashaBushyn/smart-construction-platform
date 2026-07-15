package com.smartconstruction.task.timelog;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Тайм-трекінг: кожен користувач логує/бачить лише свій час (userId - з токена).
@RestController
@RequestMapping("/api/time-logs")
public class TimeLogController {

    private final TimeLogService timeLogService;

    public TimeLogController(TimeLogService timeLogService) {
        this.timeLogService = timeLogService;
    }

    @PostMapping
    public ResponseEntity<TimeLogResponse> log(
            @Valid @RequestBody LogTimeRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        TimeLogResponse response = timeLogService.log(currentUser.userId(), request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/my/summary")
    public ResponseEntity<TimeSummaryResponse> summary(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(timeLogService.summary(currentUser.userId()));
    }

    @GetMapping("/my")
    public ResponseEntity<List<TimeLogResponse>> recent(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(timeLogService.recent(currentUser.userId()));
    }

    @GetMapping("/my/today")
    public ResponseEntity<List<TimeLogResponse>> today(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(timeLogService.today(currentUser.userId()));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<TimeLogResponse> updateToday(
            @PathVariable Long id,
            @Valid @RequestBody UpdateTimeLogRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(timeLogService.updateToday(id, currentUser.userId(), request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteToday(
            @PathVariable Long id,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        timeLogService.deleteToday(id, currentUser.userId());
        return ResponseEntity.noContent().build();
    }
}
