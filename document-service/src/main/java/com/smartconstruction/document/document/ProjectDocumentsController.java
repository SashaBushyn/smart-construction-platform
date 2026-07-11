package com.smartconstruction.document.document;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Окремий контролер під /api/projects/{projectId}/documents - клас-рівневий @RequestMapping
// DocumentController вже займає /api/documents
@RestController
@RequestMapping("/api/projects/{projectId}/documents")
public class ProjectDocumentsController {

    private final DocumentService documentService;

    public ProjectDocumentsController(DocumentService documentService) {
        this.documentService = documentService;
    }

    @GetMapping
    public ResponseEntity<List<DocumentResponse>> listByProject(@PathVariable Long projectId) {
        return ResponseEntity.ok(documentService.listByProject(projectId));
    }
}
