package com.smartconstruction.task.client;

// Кидається, коли project-service явно підтвердив (404), що проєкту/етапу не існує
public class InvalidReferenceException extends RuntimeException {

    public InvalidReferenceException(String message) {
        super(message);
    }
}
