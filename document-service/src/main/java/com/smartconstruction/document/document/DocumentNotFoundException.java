package com.smartconstruction.document.document;

public class DocumentNotFoundException extends RuntimeException {

    public DocumentNotFoundException(Long id) {
        super("Document with id " + id + " not found");
    }
}
