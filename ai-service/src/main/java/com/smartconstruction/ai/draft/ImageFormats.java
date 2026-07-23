package com.smartconstruction.ai.draft;

// Визначає формат зображення за сигнатурою (magic bytes), а не за Content-Type від
// клієнта (той бреше: iPhone часто шле HEIC як "image/jpeg"). Провайдери ШІ приймають
// лише jpeg/png/gif/webp — усе інше відсікаємо з дружньою помилкою.
public final class ImageFormats {

    private ImageFormats() {
    }

    private static int u(byte b) {
        return b & 0xff;
    }

    /** MIME за байтами, або null якщо формат не підтримується (напр. HEIC). */
    public static String detectMime(byte[] b) {
        if (b == null) {
            return null;
        }
        if (b.length >= 3 && u(b[0]) == 0xFF && u(b[1]) == 0xD8 && u(b[2]) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && u(b[0]) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') {
            return "image/png";
        }
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F') {
            return "image/gif";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        return null;
    }
}
