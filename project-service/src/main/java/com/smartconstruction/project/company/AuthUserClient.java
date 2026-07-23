package com.smartconstruction.project.company;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import com.smartconstruction.security.InternalApiKey;

import java.util.List;

@Component
public class AuthUserClient {

    private final RestClient restClient;
    private final String apiKey;

    public AuthUserClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder builder,
                          @Value("${internal.api-key}") String apiKey) {
        // Fail-fast: сервіс не стартує з порожнім/слабким internal-ключем.
        InternalApiKey.requireStrong(apiKey);
        this.restClient = builder.baseUrl("lb://AUTH-SERVICE").build();
        this.apiKey = apiKey;
    }

    public List<AuthUserProfile> list(List<Long> userIds) {
        if (userIds.isEmpty()) {
            return List.of();
        }
        try {
            List<AuthUserProfile> users = restClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/internal/users")
                            .queryParam("ids", userIds.stream()
                                    .map(String::valueOf)
                                    .collect(java.util.stream.Collectors.joining(",")))
                            .build())
                    .header("X-Internal-Api-Key", apiKey)
                    .retrieve()
                    .body(new ParameterizedTypeReference<List<AuthUserProfile>>() {
                    });
            return users == null ? List.of() : users;
        } catch (RestClientException ex) {
            throw new CompanyDirectoryUnavailableException(ex);
        }
    }

    public AuthUserProfile update(Long userId, UpdateCompanyMemberRequest request) {
        try {
            AuthUserProfile user = restClient.patch()
                    .uri("/internal/users/{id}", userId)
                    .header("X-Internal-Api-Key", apiKey)
                    .body(request)
                    .retrieve()
                    .body(AuthUserProfile.class);
            if (user == null) {
                throw new CompanyDirectoryUnavailableException(null);
            }
            return user;
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode() == HttpStatus.CONFLICT) {
                throw new CompanyProfileConflictException();
            }
            throw new CompanyDirectoryUnavailableException(ex);
        } catch (RestClientException ex) {
            throw new CompanyDirectoryUnavailableException(ex);
        }
    }
}
