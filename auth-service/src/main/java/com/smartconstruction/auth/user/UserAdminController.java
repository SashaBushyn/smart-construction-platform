package com.smartconstruction.auth.user;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Керування користувачами - лише ADMIN (перевірка @PreAuthorize, method security
// увімкнено в SecurityConfig auth-service).
@RestController
@RequestMapping("/api/auth/users")
@PreAuthorize("hasRole('ADMIN')")
public class UserAdminController {

    private final UserAdminService userAdminService;

    public UserAdminController(UserAdminService userAdminService) {
        this.userAdminService = userAdminService;
    }

    @GetMapping
    public ResponseEntity<List<UserSummaryResponse>> listUsers() {
        return ResponseEntity.ok(userAdminService.listUsers());
    }

    // Кандидати на менеджера проєкту - доступно також HEAD_MANAGER (не лише ADMIN),
    // бо HEAD_MANAGER передає проєкти іншим менеджерам. Method-level @PreAuthorize
    // перекриває class-level "hasRole('ADMIN')".
    @GetMapping("/managers")
    @PreAuthorize("hasAnyRole('ADMIN', 'HEAD_MANAGER')")
    public ResponseEntity<List<ManagerOptionResponse>> listManagerCandidates() {
        return ResponseEntity.ok(userAdminService.listManagerCandidates());
    }

    // Активні WORKER для вибору учасників та виконавців задач.
    // Доступно будь-якому автентифікованому (перекриває class-level ADMIN-only).
    @GetMapping("/workers")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<ManagerOptionResponse>> listWorkers(@RequestParam List<Long> ids) {
        return ResponseEntity.ok(userAdminService.listWorkers(ids));
    }

    @PatchMapping("/{id}/role")
    public ResponseEntity<UserSummaryResponse> assignRole(
            @PathVariable Long id,
            @Valid @RequestBody AssignRoleRequest request
    ) {
        return ResponseEntity.ok(userAdminService.assignRole(id, request.role()));
    }
}
