package com.smartconstruction.security;

public final class InternalApiKey {

    private InternalApiKey() {
    }

    public static void requireStrong(String apiKey) {
        if (apiKey == null || apiKey.strip().length() < 32) {
            throw new IllegalStateException(
                    "INTERNAL_API_KEY must be set to a strong, non-default value "
                            + "of at least 32 characters. "
                            + "Set the INTERNAL_API_KEY environment variable before starting the service.");
        }
    }
}
