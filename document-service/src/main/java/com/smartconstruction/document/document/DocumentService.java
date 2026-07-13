package com.smartconstruction.document.document;

import com.smartconstruction.document.storage.MinioStorageService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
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

    @Transactional(readOnly = true)
    public List<DocumentResponse> listByProject(Long projectId) {
        return documentRepository.findByProjectIdOrderByUploadedAtDesc(projectId).stream()
                .map(DocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DocumentResponse> listByTask(Long taskId) {
        return documentRepository.findByTaskIdOrderByUploadedAtDesc(taskId).stream()
                .map(DocumentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Document getMetadata(Long id) {
        return documentRepository.findById(id).orElseThrow(() -> new DocumentNotFoundException(id));
    }

    /**
     * Повертає потік байтів файлу з MinIO. Викликач (контролер) відповідає за закриття
     * потоку - він передається напряму у тіло HTTP-відповіді.
     */
    @Transactional(readOnly = true)
    public InputStream download(Document document) {
        return storageService.retrieve(document.getStorageKey());
    }
}
