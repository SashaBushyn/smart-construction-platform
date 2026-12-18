package com.smartconstruction.project.contact;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.time.Instant;
import java.util.Map;

@RestControllerAdvice
public class ProjectContactExceptionHandler {

    @ExceptionHandler(ProjectContactNotFoundException.class)
    public ResponseEntity<Map<String, Object>> handleNotFound(ProjectContactNotFoundException ex) {
        return response(HttpStatus.NOT_FOUND, ex.getMessage());
    }

    @ExceptionHandler(ProjectContactForbiddenException.class)
    public ResponseEntity<Map<String, Object>> handleForbidden(ProjectContactForbiddenException ex) {
        return response(HttpStatus.FORBIDDEN, ex.getMessage());
    }

    @ExceptionHandler(ProjectContactConflictException.class)
    public ResponseEntity<Map<String, Object>> handleConflict(ProjectContactConflictException ex) {
        return response(HttpStatus.CONFLICT, ex.getMessage());
    }

    private ResponseEntity<Map<String, Object>> response(HttpStatus status, String message) {
        return ResponseEntity.status(status).body(Map.of(
                "timestamp", Instant.now().toString(),
                "status", status.value(),
                "error", status.getReasonPhrase(),
                "message", message
        ));
    }
}
