package com.smartconstruction.project.contact;

import com.smartconstruction.security.AuthenticatedUser;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/projects/{projectId}/contacts")
public class ProjectContactController {

    private final ProjectContactService contactService;

    public ProjectContactController(ProjectContactService contactService) {
        this.contactService = contactService;
    }

    @GetMapping
    public ResponseEntity<List<ProjectContactResponse>> list(
            @PathVariable Long projectId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(contactService.list(projectId, currentUser));
    }

    @PostMapping
    public ResponseEntity<ProjectContactResponse> create(
            @PathVariable Long projectId,
            @Valid @RequestBody ProjectContactRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(contactService.create(projectId, request, currentUser));
    }

    @PutMapping("/{contactId}")
    public ResponseEntity<ProjectContactResponse> update(
            @PathVariable Long projectId,
            @PathVariable Long contactId,
            @Valid @RequestBody ProjectContactRequest request,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        return ResponseEntity.ok(contactService.update(projectId, contactId, request, currentUser));
    }

    @DeleteMapping("/{contactId}")
    public ResponseEntity<Void> delete(
            @PathVariable Long projectId,
            @PathVariable Long contactId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        contactService.delete(projectId, contactId, currentUser);
        return ResponseEntity.noContent().build();
    }
}
