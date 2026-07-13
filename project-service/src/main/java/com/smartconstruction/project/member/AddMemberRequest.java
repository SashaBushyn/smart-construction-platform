package com.smartconstruction.project.member;

import jakarta.validation.constraints.NotNull;

// Додавання учасника проєкту (Таска #33).
public record AddMemberRequest(
        @NotNull Long userId
) {
}
