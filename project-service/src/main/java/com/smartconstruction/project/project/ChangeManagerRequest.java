package com.smartconstruction.project.project;

import jakarta.validation.constraints.NotNull;

// Запит на передачу проєкту іншому менеджеру (Таска #29).
public record ChangeManagerRequest(
        @NotNull Long managerUserId
) {
}
