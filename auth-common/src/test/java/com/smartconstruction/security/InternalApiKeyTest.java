package com.smartconstruction.security;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class InternalApiKeyTest {

    @Test
    void rejectsNull() {
        assertThatThrownBy(() -> InternalApiKey.requireStrong(null))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("INTERNAL_API_KEY");
    }

    @Test
    void rejectsBlank() {
        assertThatThrownBy(() -> InternalApiKey.requireStrong("   "))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void rejectsShortKey() {
        assertThatThrownBy(() -> InternalApiKey.requireStrong("too-short"))
                .isInstanceOf(IllegalStateException.class);
    }

    @Test
    void acceptsStrongKey() {
        assertThatCode(() -> InternalApiKey.requireStrong("a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4"))
                .doesNotThrowAnyException();
    }
}
