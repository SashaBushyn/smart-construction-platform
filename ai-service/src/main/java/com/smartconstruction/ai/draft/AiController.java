package com.smartconstruction.ai.draft;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.List;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final AiDraftService draftService;

    public AiController(AiDraftService draftService) {
        this.draftService = draftService;
    }

    // Надиктований у браузері текст → чернетка етапів/задач.
    @PostMapping("/tasks/from-text")
    public ResponseEntity<AiDraft> fromText(@Valid @RequestBody ParseTextRequest request) {
        return ResponseEntity.ok(draftService.fromText(request.transcript(), request.existingStages()));
    }

    // Фото → чернетка етапів/задач (Claude vision).
    @PostMapping("/tasks/from-photo")
    public ResponseEntity<AiDraft> fromPhoto(
            @RequestParam("image") MultipartFile image,
            @RequestParam(value = "existingStages", required = false) List<String> existingStages
    ) {
        if (image.isEmpty()) {
            throw new IllegalArgumentException("Image file is required");
        }
        try {
            AiDraft draft = draftService.fromImage(
                    image.getBytes(), image.getContentType(), existingStages);
            return ResponseEntity.ok(draft);
        } catch (IOException ex) {
            throw new IllegalArgumentException("Could not read the uploaded image");
        }
    }
}
