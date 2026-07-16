package com.smartconstruction.ai.draft;

import com.smartconstruction.ai.config.AiProperties;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

// Фасад: обирає активний провайдер (app.ai.provider) і делегує йому генерацію.
@Service
public class AiDraftService {

    private final Map<AiProvider, DraftGenerator> generators;
    private final AiProperties properties;

    public AiDraftService(List<DraftGenerator> generatorList, AiProperties properties) {
        this.generators = generatorList.stream()
                .collect(Collectors.toMap(DraftGenerator::provider, Function.identity()));
        this.properties = properties;
    }

    public AiDraft fromText(String transcript, List<String> existingStages) {
        return pick().fromText(transcript, existingStages);
    }

    public AiDraft fromImage(byte[] imageBytes, String contentType, List<String> existingStages) {
        return pick().fromImage(imageBytes, contentType, existingStages);
    }

    private DraftGenerator pick() {
        AiProvider provider = properties.providerEnum();
        DraftGenerator generator = generators.get(provider);
        if (generator == null) {
            throw new AiUnavailableException("No AI generator configured for provider " + provider, null);
        }
        return generator;
    }
}
