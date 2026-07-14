package com.smartconstruction.project.company;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.Map;

@RestControllerAdvice
public class CompanyExceptionHandler {

    @ExceptionHandler(CompanyAccessException.class)
    public ResponseEntity<Map<String, Object>> handleAccess(CompanyAccessException ex) {
        return error(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(CompanyMemberNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(CompanyMemberNotFoundException ex) {
        return error(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(CompanyProfileConflictException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(CompanyProfileConflictException ex) {
        return error(HttpStatus.CONFLICT, ex.getMessage());
    }

    @ExceptionHandler(CompanyDirectoryUnavailableException.class)
    public ResponseEntity<Map<String, Object>> handleDirectory(CompanyDirectoryUnavailableException ex) {
        return error(HttpStatus.SERVICE_UNAVAILABLE, ex.getMessage());
    }

    private ResponseEntity<Map<String, Object>> error(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "status", status.value(),
                "error", status.getReasonPhrase(),
                "message", message
        ));
    }
}
