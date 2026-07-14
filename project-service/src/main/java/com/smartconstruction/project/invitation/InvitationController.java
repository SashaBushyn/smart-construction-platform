package com.smartconstruction.project.invitation;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class InvitationController {

    private final InvitationService invitationService;

    public InvitationController(InvitationService invitationService) {
        this.invitationService = invitationService;
    }

    @PostMapping("/projects/{projectId}/invitations")
    public ResponseEntity<CreatedInvitationResponse> create(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateInvitationRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(invitationService.create(projectId, request, currentUser));
    }

    @PostMapping("/companies/current/invitations")
    public ResponseEntity<CreatedInvitationResponse> createForCurrentCompany(
            @Valid @RequestBody CreateCompanyInvitationRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(invitationService.createForCurrentCompany(request, currentUser));
    }

    @GetMapping("/invitations/{token}")
    public ResponseEntity<InvitationResponse> get(@PathVariable String token) {
        return ResponseEntity.ok(invitationService.getPending(token));
    }

    @PostMapping("/invitations/{token}/accept")
    public ResponseEntity<InvitationResponse> accept(
            @PathVariable String token,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(invitationService.accept(token, currentUser));
    }
}
