package com.smartconstruction.task.client;

// Кидається на будь-яку іншу проблему з project-service (недоступний, таймаут, 401/403/5xx) -
// тобто коли ми НЕ змогли достовірно підтвердити ні існування, ні відсутність ресурсу
public class ProjectServiceUnavailableException extends RuntimeException {

    public ProjectServiceUnavailableException(Throwable cause) {
        super("project-service is unavailable", cause);
    }
}
