package com.smartconstruction.project.stage;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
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
@RequestMapping("/api/projects/{projectId}/stages")
public class StageController {

    private final StageService stageService;

    public StageController(StageService stageService) {
        this.stageService = stageService;
    }

    @PostMapping
    public ResponseEntity<StageResponse> create(
            @PathVariable Long projectId,
            @Valid @RequestBody CreateStageRequest request
    ) {
        StageResponse response = stageService.create(projectId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{stageId}")
    public ResponseEntity<StageResponse> getById(@PathVariable Long projectId, @PathVariable Long stageId) {
        return ResponseEntity.ok(stageService.getById(projectId, stageId));
    }

    @GetMapping
    public ResponseEntity<List<StageResponse>> list(@PathVariable Long projectId) {
        return ResponseEntity.ok(stageService.listByProject(projectId));
    }

    @PutMapping("/{stageId}")
    public ResponseEntity<StageResponse> update(
            @PathVariable Long projectId,
            @PathVariable Long stageId,
            @Valid @RequestBody UpdateStageRequest request
    ) {
        return ResponseEntity.ok(stageService.update(projectId, stageId, request));
    }

    @DeleteMapping("/{stageId}")
    public ResponseEntity<Void> delete(@PathVariable Long projectId, @PathVariable Long stageId) {
        stageService.delete(projectId, stageId);
        return ResponseEntity.noContent().build();
    }
}
