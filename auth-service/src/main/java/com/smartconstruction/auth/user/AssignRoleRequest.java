package com.smartconstruction.auth.user;

import com.smartconstruction.security.Role;
import jakarta.validation.constraints.NotNull;

public record AssignRoleRequest(
        @NotNull Role role
) {
}
