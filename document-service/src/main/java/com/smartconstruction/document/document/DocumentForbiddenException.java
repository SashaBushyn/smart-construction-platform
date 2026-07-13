package com.smartconstruction.document.document;

// Кидається, коли користувач не має права завантажувати документ (→ 403).
public class DocumentForbiddenException extends RuntimeException {
    public DocumentForbiddenException(String message) {
        super(message);
    }
}
