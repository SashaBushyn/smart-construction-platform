package com.smartconstruction.auth.user;

import com.smartconstruction.security.Role;

// Полегшений варіант користувача для вибору менеджера проєкту (dropdown у UI).
// Не віддає email/enabled/createdAt - на відміну від UserSummaryResponse (admin-only).
public record ManagerOptionResponse(
        Long id,
        String fullName,
        Role role
) {
    public static ManagerOptionResponse from(User user) {
        return new ManagerOptionResponse(
                user.getId(),
                user.getFullName(),
                user.getRole()
        );
    }
}
