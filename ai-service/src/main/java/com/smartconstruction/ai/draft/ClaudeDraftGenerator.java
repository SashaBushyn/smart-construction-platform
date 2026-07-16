package com.smartconstruction.ai.draft;

import com.anthropic.client.AnthropicClient;
import com.anthropic.errors.AnthropicServiceException;
import com.anthropic.models.messages.Base64ImageSource;
import com.anthropic.models.messages.ContentBlockParam;
import com.anthropic.models.messages.ImageBlockParam;
import com.anthropic.models.messages.MessageCreateParams;
import com.anthropic.models.messages.StructuredMessageCreateParams;
import com.anthropic.models.messages.TextBlockParam;
import com.smartconstruction.ai.config.AiProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.Base64;
import java.util.List;

// Провайдер Claude: офіційний anthropic-java SDK + structured output (vision для фото).
@Component
public class ClaudeDraftGenerator extends AbstractDraftGenerator {

    private static final Logger log = LoggerFactory.getLogger(ClaudeDraftGenerator.class);

    private final AnthropicClient client;
    private final AiProperties properties;

    public ClaudeDraftGenerator(AnthropicClient client, AiProperties properties) {
        this.client = client;
        this.properties = properties;
    }

    @Override
    public AiProvider provider() {
        return AiProvider.CLAUDE;
    }

    @Override
    public AiDraft fromText(String transcript, List<String> existingStages) {
        String userText = existingStagesLine(existingStages) + "Manager's dictation:\n" + transcript;
        return complete(List.of(
                ContentBlockParam.ofText(TextBlockParam.builder().text(userText).build())
        ));
    }

    @Override
    public AiDraft fromImage(byte[] imageBytes, String contentType, List<String> existingStages) {
        String base64 = Base64.getEncoder().encodeToString(imageBytes);
        String userText = existingStagesLine(existingStages) + IMAGE_USER_TEXT;
        return complete(List.of(
                ContentBlockParam.ofImage(ImageBlockParam.builder()
                        .source(Base64ImageSource.builder()
                                .mediaType(mediaType(contentType))
                                .data(base64)
                                .build())
                        .build()),
                ContentBlockParam.ofText(TextBlockParam.builder().text(userText).build())
        ));
    }

    // Виклик Claude зі structured output → нормалізована чернетка.
    private AiDraft complete(List<ContentBlockParam> userBlocks) {
        StructuredMessageCreateParams<AiDraft> params = MessageCreateParams.builder()
                .model(properties.getAnthropic().getModel())
                .maxTokens(4096L)
                .system(SYSTEM_PROMPT)
                .outputConfig(AiDraft.class)
                .addUserMessageOfBlockParams(userBlocks)
                .build();

        try {
            AiDraft raw = client.messages().create(params).content().stream()
                    .flatMap(block -> block.text().stream())
                    .map(typed -> typed.text())
                    .findFirst()
                    .orElse(new AiDraft(List.of(), List.of()));
            return normalize(raw);
        } catch (AnthropicServiceException ex) {
            log.warn("Claude call failed: {}", ex.getMessage());
            throw new AiUnavailableException("AI service is temporarily unavailable", ex);
        } catch (RuntimeException ex) {
            log.warn("Claude draft generation failed: {}", ex.getMessage());
            throw new AiUnavailableException("Failed to generate AI draft", ex);
        }
    }

    private Base64ImageSource.MediaType mediaType(String contentType) {
        if (contentType == null) {
            return Base64ImageSource.MediaType.IMAGE_JPEG;
        }
        return switch (contentType.toLowerCase()) {
            case "image/png" -> Base64ImageSource.MediaType.IMAGE_PNG;
            case "image/gif" -> Base64ImageSource.MediaType.IMAGE_GIF;
            case "image/webp" -> Base64ImageSource.MediaType.IMAGE_WEBP;
            default -> Base64ImageSource.MediaType.IMAGE_JPEG;
        };
    }
}
