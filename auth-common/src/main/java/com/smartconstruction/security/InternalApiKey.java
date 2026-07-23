package com.smartconstruction.security;

/**
 * Fail-fast перевірка ключа міжсервісного /internal/** доступу. Викликається при
 * старті (у конструкторах бінів, що використовують ключ), тож сервіс не підніметься
 * з порожнім або відомим committed-дефолтом — це закриває сценарій, коли /internal
 * доступний ззовні зі спільним публічним ключем.
 */
public final class InternalApiKey {

    // Старий committed-дефолт; більше не приймається як валідний ключ.
    static final String KNOWN_WEAK_DEFAULT = "REDACTED-LEGACY-DEFAULT";

    private InternalApiKey() {
    }

    public static void requireStrong(String apiKey) {
        if (apiKey == null || apiKey.isBlank() || apiKey.equals(KNOWN_WEAK_DEFAULT)) {
            throw new IllegalStateException(
                    "INTERNAL_API_KEY must be set to a strong, non-default value "
                            + "(the old 'REDACTED-LEGACY-DEFAULT' default is rejected). "
                            + "Set the INTERNAL_API_KEY environment variable before starting the service.");
        }
    }
}
