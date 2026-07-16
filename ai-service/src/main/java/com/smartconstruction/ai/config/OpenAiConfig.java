package com.smartconstruction.ai.config;

import org.springframework.boot.web.client.ClientHttpRequestFactories;
import org.springframework.boot.web.client.ClientHttpRequestFactorySettings;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class OpenAiConfig {

    // Окремий RestClient для OpenAI (звичайний HTTP, без load-balancer). Читання до 60с —
    // виклики генерації бувають повільні. Ключ підставляється у самому генераторі per-request.
    @Bean
    public RestClient openAiRestClient() {
        ClientHttpRequestFactorySettings settings = ClientHttpRequestFactorySettings.DEFAULTS
                .withConnectTimeout(Duration.ofSeconds(5))
                .withReadTimeout(Duration.ofSeconds(60));

        return RestClient.builder()
                .baseUrl("https://api.openai.com")
                .requestFactory(ClientHttpRequestFactories.get(settings))
                .build();
    }
}
