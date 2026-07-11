package com.smartconstruction.document.document;

import java.time.Instant;

public record DocumentResponse(
        Long id,
        Long projectId,
        Long taskId,
        String fileName,
        String mimeType,
        long sizeBytes,
        Long uploadedBy,
        Instant uploadedAt
) {
    public static DocumentResponse from(Document document) {
        return new DocumentResponse(
                document.getId(),
                document.getProjectId(),
                document.getTaskId(),
                document.getFileName(),
                document.getMimeType(),
                document.getSizeBytes(),
                document.getUploadedBy(),
                document.getUploadedAt()
        );
    }
}
