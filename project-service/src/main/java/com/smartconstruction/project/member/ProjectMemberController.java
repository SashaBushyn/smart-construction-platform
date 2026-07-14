package com.smartconstruction.project.member;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/members")
public class ProjectMemberController {

    private final ProjectMemberService memberService;

    public ProjectMemberController(ProjectMemberService memberService) {
        this.memberService = memberService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectMemberResponse>> list(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(memberService.list(projectId, currentUser));
    }

    @GetMapping("/available")
    public ResponseEntity<List<AvailableWorkerResponse>> listAvailable(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(memberService.listAvailableWorkers(projectId, currentUser));
    }

    @PostMapping
    public ResponseEntity<ProjectMemberResponse> add(
            @PathVariable Long projectId,
            @Valid @RequestBody AddMemberRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        ProjectMemberResponse response = memberService.add(projectId, request.userId(), currentUser);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @DeleteMapping("/{userId}")
    public ResponseEntity<Void> remove(
            @PathVariable Long projectId,
            @PathVariable Long userId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        memberService.remove(projectId, userId, currentUser);
        return ResponseEntity.noContent().build();
    }
}
