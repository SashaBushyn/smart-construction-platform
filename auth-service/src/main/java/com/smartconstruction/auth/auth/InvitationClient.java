package com.smartconstruction.auth.auth;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@Component
public class InvitationClient {

    private final RestClient restClient;

    public InvitationClient(@Qualifier("loadBalancedRestClientBuilder") RestClient.Builder builder) {
        this.restClient = builder.baseUrl("lb://PROJECT-SERVICE").build();
    }

    public void validate(String token, String email) {
        try {
            InvitationRef invitation = restClient.get()
                    .uri("/api/invitations/{token}", token)
                    .retrieve()
                    .body(InvitationRef.class);
            if (invitation == null || !invitation.email().equalsIgnoreCase(email.trim())) {
                throw new InvalidInvitationException();
            }
        } catch (HttpClientErrorException ex) {
            throw new InvalidInvitationException();
        } catch (RestClientException ex) {
            throw new InvitationServiceUnavailableException(ex);
        }
    }

    private record InvitationRef(String email) {
    }
}
