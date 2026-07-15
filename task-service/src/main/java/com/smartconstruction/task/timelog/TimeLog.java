package com.smartconstruction.task.timelog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "time_logs")
public class TimeLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "project_id", nullable = false)
    private Long projectId;

    @Column(name = "task_id")
    private Long taskId;

    @Column(nullable = false)
    private Integer minutes;

    @Column(name = "work_date", nullable = false)
    private LocalDate workDate;

    @Column(length = 500)
    private String note;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    protected TimeLog() {
        // JPA
    }

    public TimeLog(Long userId, Long projectId, Long taskId, Integer minutes, LocalDate workDate, String note) {
        this.userId = userId;
        this.projectId = projectId;
        this.taskId = taskId;
        this.minutes = minutes;
        this.workDate = workDate;
        this.note = note;
    }

    @PrePersist
    void onPrePersist() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public Long getUserId() {
        return userId;
    }

    public Long getProjectId() {
        return projectId;
    }

    public Long getTaskId() {
        return taskId;
    }

    public Integer getMinutes() {
        return minutes;
    }

    public LocalDate getWorkDate() {
        return workDate;
    }

    public String getNote() {
        return note;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void updateMinutes(Integer minutes) {
        this.minutes = minutes;
    }
}
