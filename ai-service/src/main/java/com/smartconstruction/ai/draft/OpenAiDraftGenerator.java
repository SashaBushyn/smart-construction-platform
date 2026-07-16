package com.smartconstruction.ai.draft;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartconstruction.ai.config.AiProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.Base64;
import java.util.List;
import java.util.Map;

// Провайдер OpenAI (ChatGPT): прямий HTTP до /v1/chat/completions зі structured output
// (response_format=json_schema). Vision — через image_url з data-URI.
@Component
public class OpenAiDraftGenerator extends AbstractDraftGenerator {

    private static final Logger log = LoggerFactory.getLogger(OpenAiDraftGenerator.class);

    // JSON-схема відповіді (та сама форма, що й AiDraft). OpenAI strict-режим вимагає
    // additionalProperties:false і всі поля в required.
    private static final Map<String, Object> DRAFT_SCHEMA = Map.of(
            "type", "object",
            "additionalProperties", false,
            "required", List.of("stages", "tasks"),
            "properties", Map.of(
                    "stages", Map.of(
                            "type", "array",
                            "items", Map.of(
                                    "type", "object",
                                    "additionalProperties", false,
                                    "required", List.of("name"),
                                    "properties", Map.of("name", Map.of("type", "string"))
                            )
                    ),
                    "tasks", Map.of(
                            "type", "array",
                            "items", Map.of(
                                    "type", "object",
                                    "additionalProperties", false,
                                    "required", List.of("title", "description", "priority", "stage"),
                                    "properties", Map.of(
                                            "title", Map.of("type", "string"),
                                            "description", Map.of("type", "string"),
                                            "priority", Map.of(
                                                    "type", "string",
                                                    "enum", List.of("LOW", "MEDIUM", "HIGH", "URGENT")),
                                            "stage", Map.of("type", "string")
                                    )
                            )
                    )
            )
    );

    private final RestClient restClient;
    private final AiProperties properties;
    private final ObjectMapper objectMapper;

    public OpenAiDraftGenerator(
            @Qualifier("openAiRestClient") RestClient restClient,
            AiProperties properties,
            ObjectMapper objectMapper
    ) {
        this.restClient = restClient;
        this.properties = properties;
        this.objectMapper = objectMapper;
    }

    @Override
    public AiProvider provider() {
        return AiProvider.OPENAI;
    }

    @Override
    public AiDraft fromText(String transcript, List<String> existingStages) {
        String userText = existingStagesLine(existingStages) + "Manager's dictation:\n" + transcript;
        // content для текстового запиту — простий рядок.
        return complete(userText);
    }

    @Override
    public AiDraft fromImage(byte[] imageBytes, String contentType, List<String> existingStages) {
        String mime = (contentType == null || contentType.isBlank()) ? "image/jpeg" : contentType;
        String dataUri = "data:" + mime + ";base64," + Base64.getEncoder().encodeToString(imageBytes);
        String userText = existingStagesLine(existingStages) + IMAGE_USER_TEXT;
        // content для фото — масив [текст, image_url].
        List<Map<String, Object>> content = List.of(
                Map.of("type", "text", "text", userText),
                Map.of("type", "image_url", "image_url", Map.of("url", dataUri))
        );
        return complete(content);
    }

    // Виклик OpenAI. userContent — String (текст) або List<...> (мультимодально).
    private AiDraft complete(Object userContent) {
        Map<String, Object> body = Map.of(
                "model", properties.getOpenai().getModel(),
                "messages", List.of(
                        Map.of("role", "system", "content", SYSTEM_PROMPT),
                        Map.of("role", "user", "content", userContent)
                ),
                "response_format", Map.of(
                        "type", "json_schema",
                        "json_schema", Map.of(
                                "name", "ai_draft",
                                "strict", true,
                                "schema", DRAFT_SCHEMA
                        )
                )
        );

        try {
            String response = restClient.post()
                    .uri("/v1/chat/completions")
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + properties.getOpenai().getApiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(String.class);

            JsonNode root = objectMapper.readTree(response);
            String content = root.path("choices").path(0).path("message").path("content").asText();
            if (content == null || content.isBlank()) {
                return new AiDraft(List.of(), List.of());
            }
            AiDraft raw = objectMapper.readValue(content, AiDraft.class);
            return normalize(raw);
        } catch (RestClientException ex) {
            log.warn("OpenAI call failed: {}", ex.getMessage());
            throw new AiUnavailableException("AI service is temporarily unavailable", ex);
        } catch (RuntimeException | com.fasterxml.jackson.core.JsonProcessingException ex) {
            log.warn("OpenAI draft generation failed: {}", ex.getMessage());
            throw new AiUnavailableException("Failed to generate AI draft", ex);
        }
    }
}
