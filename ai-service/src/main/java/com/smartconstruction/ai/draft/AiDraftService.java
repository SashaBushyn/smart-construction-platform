package com.smartconstruction.ai.draft;

import com.smartconstruction.ai.client.ProjectContextProvider;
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
    private final ProjectContextProvider projectContextProvider;

    public AiDraftService(
            List<DraftGenerator> generatorList,
            AiProperties properties,
            ProjectContextProvider projectContextProvider
    ) {
        this.generators = generatorList.stream()
                .collect(Collectors.toMap(DraftGenerator::provider, Function.identity()));
        this.properties = properties;
        this.projectContextProvider = projectContextProvider;
    }

    public AiDraft fromText(Long projectId, String transcript) {
        return pick().fromText(transcript, projectContextProvider.getAccessibleStageNames(projectId));
    }

    public AiDraft fromImage(Long projectId, byte[] imageBytes, String contentType) {
        return pick().fromImage(
                imageBytes,
                contentType,
                projectContextProvider.getAccessibleStageNames(projectId)
        );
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
