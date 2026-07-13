package com.smartconstruction.document.document;

import com.smartconstruction.security.AuthenticatedUser;
import org.springframework.core.io.InputStreamResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/documents")
public class DocumentController {

    private final DocumentService documentService;

    public DocumentController(DocumentService documentService) {
        this.documentService = documentService;
    }

    // Документи (фото) конкретної задачі: GET /api/documents?taskId=123.
    // Під /api/documents/** (маршрут gateway веде сюди), тож не конфліктує з /api/tasks/**.
    @GetMapping(params = "taskId")
    public ResponseEntity<List<DocumentResponse>> listByTask(@RequestParam("taskId") Long taskId) {
        return ResponseEntity.ok(documentService.listByTask(taskId));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<DocumentResponse> upload(
            @RequestParam("file") MultipartFile file,
            @RequestParam("projectId") Long projectId,
            @RequestParam(value = "taskId", required = false) Long taskId,
            @AuthenticationPrincipal AuthenticatedUser currentUser
    ) {
        DocumentResponse response = documentService.upload(projectId, taskId, currentUser.userId(), file);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> download(@PathVariable Long id) {
        Document document = documentService.getMetadata(id);
        InputStream stream = documentService.download(document);

        MediaType contentType = document.getMimeType() != null
                ? MediaType.parseMediaType(document.getMimeType())
                : MediaType.APPLICATION_OCTET_STREAM;

        // RFC 5987 filename* для коректної передачі не-ASCII імен (кирилиця тощо)
        String encodedName = URLEncoder.encode(document.getFileName(), StandardCharsets.UTF_8).replace("+", "%20");

        return ResponseEntity.ok()
                .contentType(contentType)
                .contentLength(document.getSizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename*=UTF-8''" + encodedName)
                .body(new InputStreamResource(stream));
    }
}
