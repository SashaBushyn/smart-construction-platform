package com.smartconstruction.task.task;

// Проекція для агрегованого підрахунку задач за статусом (лічильники без завантаження списку).
public interface TaskStatusCount {
    TaskStatus getStatus();

    long getCount();
}
