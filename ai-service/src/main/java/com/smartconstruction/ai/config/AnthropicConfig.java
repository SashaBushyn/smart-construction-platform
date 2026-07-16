package com.smartconstruction.ai.config;

import com.anthropic.client.AnthropicClient;
import com.anthropic.client.okhttp.AnthropicOkHttpClient;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(AiProperties.class)
public class AnthropicConfig {

    // Singleton-клієнт Anthropic. Ключ береться з конфігу; якщо він порожній, клієнт
    // усе одно створюється, але виклики впадуть з 401 — це ловить AiExceptionHandler.
    @Bean
    public AnthropicClient anthropicClient(AiProperties properties) {
        return AnthropicOkHttpClient.builder()
                .apiKey(properties.getAnthropic().getApiKey())
                .build();
    }
}
