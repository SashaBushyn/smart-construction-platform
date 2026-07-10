package com.smartconstruction.task.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.HttpClientErrorException;

@Component
public class ProjectServiceClient {

    private final RestClient restClient;

    public ProjectServiceClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder builder) {
        this.restClient = builder.baseUrl("lb://PROJECT-SERVICE").build();
    }

    public void verifyProjectExists(Long projectId) {
        try {
            restClient.get()
                    .uri("/api/projects/{id}", projectId)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound ex) {
            throw new InvalidReferenceException("Project with id " + projectId + " does not exist");
        } catch (RestClientException ex) {
            throw new ProjectServiceUnavailableException(ex);
        }
    }

    public void verifyStageExists(Long projectId, Long stageId) {
        try {
            restClient.get()
                    .uri("/api/projects/{projectId}/stages/{stageId}", projectId, stageId)
                    .retrieve()
                    .toBodilessEntity();
        } catch (HttpClientErrorException.NotFound ex) {
            throw new InvalidReferenceException("Stage with id " + stageId + " does not exist in project " + projectId);
        } catch (RestClientException ex) {
            throw new ProjectServiceUnavailableException(ex);
        }
    }
}
