package com.smartconstruction.ai.client;

import java.util.List;

public interface ProjectContextProvider {

    List<String> getAccessibleStageNames(Long projectId);
}
