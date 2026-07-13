package com.smartconstruction.document.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;

@Component
public class ProjectServiceClient {

    private final RestClient restClient;

    public ProjectServiceClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder builder) {
        this.restClient = builder.baseUrl("lb://PROJECT-SERVICE").build();
    }

    // Чи є користувач учасником проєкту (для дозволу WORKER вантажити фото).
    public boolean isMember(Long projectId, Long userId) {
        try {
            List<MemberRef> members = restClient.get()
                    .uri("/api/projects/{id}/members", projectId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<MemberRef>>() {
                    });
            return members != null && members.stream().anyMatch(m -> userId.equals(m.userId()));
        } catch (HttpClientErrorException.NotFound ex) {
            return false;
        } catch (RestClientException ex) {
            throw new ProjectServiceUnavailableException(ex);
        }
    }

    // Мінімальна проєкція відповіді /members (решту полів Jackson ігнорує).
    public record MemberRef(Long userId) {
    }
}
