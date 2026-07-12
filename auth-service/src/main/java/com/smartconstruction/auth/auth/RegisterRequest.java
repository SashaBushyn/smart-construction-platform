package com.smartconstruction.auth.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Роль тут навмисно не приймається: публічна реєстрація завжди створює WORKER.
// Підвищення до MANAGER/HEAD_MANAGER робить ADMIN окремим ендпоінтом.
public record RegisterRequest(
        @NotBlank @Email String email,
        @NotBlank @Size(min = 8, max = 100) String password,
        @NotBlank String fullName
) {
}
