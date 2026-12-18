package com.smartconstruction.ai.config;

import com.smartconstruction.ai.draft.AiProvider;
import org.springframework.boot.context.properties.ConfigurationProperties;

// Налаштування ШІ-асистента. provider обирає активний ШІ (claude|openai);
// ключі/моделі задаються окремо для кожного провайдера.
@ConfigurationProperties(prefix = "app.ai")
public class AiProperties {

    /** Активний провайдер: "claude" (за замовч.) або "openai". */
    private String provider = "claude";

    /** Ліміт генерацій на одного користувача за хвилину (виклики Claude/OpenAI дорогі). */
    private int rateLimitPerMinute = 20;

    private final ProviderConfig anthropic = new ProviderConfig();
    private final ProviderConfig openai = new ProviderConfig();

    public AiProvider providerEnum() {
        return AiProvider.from(provider);
    }

    public String getProvider() {
        return provider;
    }

    public void setProvider(String provider) {
        this.provider = provider;
    }

    public int getRateLimitPerMinute() {
        return rateLimitPerMinute;
    }

    public void setRateLimitPerMinute(int rateLimitPerMinute) {
        this.rateLimitPerMinute = rateLimitPerMinute;
    }

    public ProviderConfig getAnthropic() {
        return anthropic;
    }

    public ProviderConfig getOpenai() {
        return openai;
    }

    // Ключ + модель для одного провайдера.
    public static class ProviderConfig {
        private String apiKey = "";
        private String model = "";

        public String getApiKey() {
            return apiKey;
        }

        public void setApiKey(String apiKey) {
            this.apiKey = apiKey;
        }

        public String getModel() {
            return model;
        }

        public void setModel(String model) {
            this.model = model;
        }
    }
}
