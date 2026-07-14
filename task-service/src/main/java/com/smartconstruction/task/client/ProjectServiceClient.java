package com.smartconstruction.task.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.HttpClientErrorException;

import java.util.List;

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

    public void verifyProjectMember(Long projectId, Long userId) {
        try {
            List<MemberRef> members = restClient.get()
                    .uri("/api/projects/{id}/members", projectId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<MemberRef>>() {
                    });
            boolean isMember = members != null && members.stream()
                    .anyMatch(member -> userId.equals(member.userId()));
            if (!isMember) {
                throw new InvalidReferenceException(
                        "User " + userId + " is not a member of project " + projectId
                );
            }
        } catch (HttpClientErrorException.NotFound ex) {
            throw new InvalidReferenceException("Project with id " + projectId + " does not exist");
        } catch (RestClientException ex) {
            throw new ProjectServiceUnavailableException(ex);
        }
    }

    private record MemberRef(Long userId) {
    }
}
