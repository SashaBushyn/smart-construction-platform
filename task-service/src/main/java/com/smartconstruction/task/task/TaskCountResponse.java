package com.smartconstruction.task.task;

// Лічильники задач проєкту (для прогрес-бару/підсумків без завантаження всіх задач).
public record TaskCountResponse(
        long total,
        long todo,
        long inProgress,
        long done
) {
}
