package com.smartconstruction.ai.draft;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;

@RestController
@RequestMapping("/api/ai/projects/{projectId}/tasks")
public class AiController {

    private final AiDraftService draftService;

    public AiController(AiDraftService draftService) {
        this.draftService = draftService;
    }

    // Надиктований у браузері текст → чернетка. Доступ до project і authoritative
    // existing stages перевіряє/завантажує ai-service через project-service.
    @PostMapping("/from-text")
    public ResponseEntity<AiDraft> fromText(
            @PathVariable Long projectId,
            @Valid @RequestBody ParseTextRequest request
    ) {
        return ResponseEntity.ok(draftService.fromText(projectId, request.transcript()));
    }

    // Фото → чернетка; список stages більше не приймається від клієнта.
    @PostMapping("/from-photo")
    public ResponseEntity<AiDraft> fromPhoto(
            @PathVariable Long projectId,
            @RequestParam("image") MultipartFile image
    ) {
        if (image.isEmpty()) {
            throw new IllegalArgumentException("Image file is required");
        }
        byte[] bytes;
        try {
            bytes = image.getBytes();
        } catch (IOException ex) {
            throw new IllegalArgumentException("Could not read the uploaded image");
        }
        // Формат визначаємо за байтами (Content-Type ненадійний). HEIC/невідоме → 400.
        String mime = ImageFormats.detectMime(bytes);
        if (mime == null) {
            throw new IllegalArgumentException(
                    "Unsupported image format. Please upload a JPEG, PNG, GIF or WebP image "
                            + "(iPhone HEIC photos are not supported).");
        }
        return ResponseEntity.ok(draftService.fromImage(projectId, bytes, mime));
    }
}
