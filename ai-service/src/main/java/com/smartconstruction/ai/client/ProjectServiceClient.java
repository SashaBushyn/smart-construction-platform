package com.smartconstruction.ai.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

@Component
public class ProjectServiceClient implements ProjectContextProvider {

    private final RestClient restClient;

    public ProjectServiceClient(
            @Qualifier("loadBalancedRestClientBuilder") RestClient.Builder builder
    ) {
        this.restClient = builder.baseUrl("lb://PROJECT-SERVICE").build();
    }

    /**
     * First resolves the project through its role-scoped endpoint. project-service
     * deliberately returns 404 for projects the caller cannot see. Only after that
     * check do we load the authoritative stage names used in the AI prompt.
     */
    @Override
    public List<String> getAccessibleStageNames(Long projectId) {
        try {
            restClient.get()
                    .uri("/api/projects/{id}", projectId)
                    .retrieve()
                    .toBodilessEntity();

            List<StageRef> stages = restClient.get()
                    .uri("/api/projects/{id}/stages", projectId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<StageRef>>() {
                    });

            if (stages == null) {
                return List.of();
            }
            return stages.stream()
                    .map(StageRef::name)
                    .filter(name -> name != null && !name.isBlank())
                    .toList();
        } catch (HttpClientErrorException.NotFound | HttpClientErrorException.Forbidden ex) {
            throw new ProjectAccessException(projectId);
        } catch (RestClientException ex) {
            throw new ProjectServiceUnavailableException(ex);
        }
    }

    private record StageRef(String name) {
    }
}
