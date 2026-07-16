package com.smartconstruction.ai.draft;

import java.util.List;

// Абстракція над провайдером ШІ: кожна реалізація (Claude/OpenAI) будує чернетку
// зі свого API. AiDraftService обирає потрібну за конфігом.
public interface DraftGenerator {

    AiProvider provider();

    AiDraft fromText(String transcript, List<String> existingStages);

    AiDraft fromImage(byte[] imageBytes, String contentType, List<String> existingStages);
}
