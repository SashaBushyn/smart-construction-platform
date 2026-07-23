package com.smartconstruction.ai.draft;

import com.smartconstruction.ai.client.ProjectContextProvider;
import com.smartconstruction.ai.config.AiProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AiDraftServiceTest {

    private RecordingDraftGenerator generator;
    private RecordingProjectContextProvider projectContextProvider;
    private AiDraftService service;

    @BeforeEach
    void setUp() {
        generator = new RecordingDraftGenerator();
        projectContextProvider = new RecordingProjectContextProvider();
        AiProperties properties = new AiProperties();
        properties.setProvider("openai");
        service = new AiDraftService(List.of(generator), properties, projectContextProvider);
    }

    @Test
    void textDraftUsesServerSideStagesForAccessibleProject() {
        List<String> stages = List.of("Foundation", "Framing");
        AiDraft expected = new AiDraft(List.of(), List.of());
        projectContextProvider.stages = stages;
        generator.result = expected;

        AiDraft actual = service.fromText(42L, "Frame the west wall");

        assertThat(actual).isSameAs(expected);
        assertThat(projectContextProvider.requestedProjectId).isEqualTo(42L);
        assertThat(generator.transcript).isEqualTo("Frame the west wall");
        assertThat(generator.existingStages).isEqualTo(stages);
    }

    @Test
    void photoDraftUsesServerSideStagesForAccessibleProject() {
        byte[] image = new byte[]{1, 2, 3};
        List<String> stages = List.of("Roofing");
        AiDraft expected = new AiDraft(List.of(), List.of());
        projectContextProvider.stages = stages;
        generator.result = expected;

        AiDraft actual = service.fromImage(7L, image, "image/jpeg");

        assertThat(actual).isSameAs(expected);
        assertThat(projectContextProvider.requestedProjectId).isEqualTo(7L);
        assertThat(generator.imageBytes).isEqualTo(image);
        assertThat(generator.contentType).isEqualTo("image/jpeg");
        assertThat(generator.existingStages).isEqualTo(stages);
    }

    private static final class RecordingProjectContextProvider implements ProjectContextProvider {
        private Long requestedProjectId;
        private List<String> stages = List.of();

        @Override
        public List<String> getAccessibleStageNames(Long projectId) {
            requestedProjectId = projectId;
            return stages;
        }
    }

    private static final class RecordingDraftGenerator implements DraftGenerator {
        private AiDraft result;
        private String transcript;
        private byte[] imageBytes;
        private String contentType;
        private List<String> existingStages;

        @Override
        public AiProvider provider() {
            return AiProvider.OPENAI;
        }

        @Override
        public AiDraft fromText(String transcript, List<String> existingStages) {
            this.transcript = transcript;
            this.existingStages = existingStages;
            return result;
        }

        @Override
        public AiDraft fromImage(byte[] imageBytes, String contentType, List<String> existingStages) {
            this.imageBytes = imageBytes;
            this.contentType = contentType;
            this.existingStages = existingStages;
            return result;
        }
    }
}
