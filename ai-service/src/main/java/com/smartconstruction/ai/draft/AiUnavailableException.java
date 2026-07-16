package com.smartconstruction.ai.draft;

// Помилка виклику Claude (немає ключа, збій мережі, 5xx від API тощо).
// Мапиться на 503 у AiExceptionHandler.
public class AiUnavailableException extends RuntimeException {

    public AiUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
