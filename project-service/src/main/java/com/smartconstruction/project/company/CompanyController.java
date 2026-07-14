package com.smartconstruction.project.company;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyWorkspaceService companyWorkspaceService;
    private final CompanyTeamService companyTeamService;

    public CompanyController(CompanyWorkspaceService companyWorkspaceService,
                             CompanyTeamService companyTeamService) {
        this.companyWorkspaceService = companyWorkspaceService;
        this.companyTeamService = companyTeamService;
    }

    @PutMapping("/current")
    public ResponseEntity<CompanyResponse> ensureCurrentWorkspace(
            @Valid @RequestBody CreateCompanyRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(companyWorkspaceService.ensureCurrentWorkspace(request, currentUser));
    }

    @GetMapping("/current/team")
    public ResponseEntity<CompanyTeamResponse> getCurrentTeam(
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(companyTeamService.getCurrentTeam(currentUser));
    }

    @PatchMapping("/current/members/{userId}")
    public ResponseEntity<CompanyTeamMemberResponse> updateMember(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateCompanyMemberRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(companyTeamService.updateProfile(userId, request, currentUser));
    }

    @PatchMapping("/current/members/{userId}/status")
    public ResponseEntity<CompanyTeamMemberResponse> updateMemberStatus(
            @PathVariable Long userId,
            @Valid @RequestBody UpdateCompanyMemberStatusRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(companyTeamService.updateStatus(userId, request, currentUser));
    }
}
