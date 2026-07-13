package com.smartconstruction.document.document;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DocumentRepository extends JpaRepository<Document, Long> {

    List<Document> findByProjectIdOrderByUploadedAtDesc(Long projectId);

    List<Document> findByTaskIdOrderByUploadedAtDesc(Long taskId);
}
