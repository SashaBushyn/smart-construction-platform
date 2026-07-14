package com.smartconstruction.project.company;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {

    private final CompanyWorkspaceService companyWorkspaceService;

    public CompanyController(CompanyWorkspaceService companyWorkspaceService) {
        this.companyWorkspaceService = companyWorkspaceService;
    }

    @PutMapping("/current")
    public ResponseEntity<CompanyResponse> ensureCurrentWorkspace(
            @Valid @RequestBody CreateCompanyRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(companyWorkspaceService.ensureCurrentWorkspace(request, currentUser));
    }
}
