package com.smartconstruction.ai.draft;

// Який ШІ використовує сервіс. Обирається в конфігу бекенда (app.ai.provider).
public enum AiProvider {
    CLAUDE,
    OPENAI;

    public static AiProvider from(String value) {
        if (value == null) {
            return CLAUDE;
        }
        return switch (value.trim().toLowerCase()) {
            case "openai", "gpt", "chatgpt" -> OPENAI;
            default -> CLAUDE;
        };
    }
}
