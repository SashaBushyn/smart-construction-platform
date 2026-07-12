package com.smartconstruction.project.project;

// Проекція для агрегованого підрахунку проєктів за статусом (дашборд-метрики).
public interface ProjectStatusCount {
    ProjectStatus getStatus();

    long getCount();
}
