package com.smartconstruction.project.project;

import java.util.Map;

// Метрики для дашборда: загальна кількість проєктів і розподіл за статусами.
// byStatus містить усі статуси (0 за замовчуванням), з role-видимістю як у списку.
public record ProjectMetricsResponse(
        long total,
        Map<ProjectStatus, Long> byStatus
) {
}
