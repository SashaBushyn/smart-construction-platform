package com.smartconstruction.document.document;

import com.smartconstruction.document.storage.MinioStorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.UUID;

@Service
public class DocumentService {

    private final DocumentRepository documentRepository;
    private final MinioStorageService storageService;

    public DocumentService(DocumentRepository documentRepository, MinioStorageService storageService) {
        this.documentRepository = documentRepository;
        this.storageService = storageService;
    }

    @Transactional
    public DocumentResponse upload(Long projectId, Long taskId, Long uploadedBy, MultipartFile file) {
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "file";
        // структурований ключ: project/{id}/{uuid}-{ім'я} - унікальний (UUID) і людиночитний
        String storageKey = "project/" + projectId + "/" + UUID.randomUUID() + "-" + originalName;

        try {
            storageService.store(storageKey, file.getInputStream(), file.getSize(), file.getContentType());
        } catch (IOException ex) {
            throw new com.smartconstruction.document.storage.StorageException("Failed to read uploaded file", ex);
        }

        Document document = new Document(
                projectId,
                taskId,
                originalName,
                file.getContentType(),
                file.getSize(),
                storageKey,
                uploadedBy
        );

        return DocumentResponse.from(documentRepository.save(document));
    }
}
