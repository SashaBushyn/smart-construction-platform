package com.smartconstruction.auth.user;

import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import com.smartconstruction.security.InternalApiKey;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.List;

@RestController
@RequestMapping("/internal/users")
public class InternalUserController {

    private final UserAdminService userAdminService;
    private final byte[] expectedApiKey;

    public InternalUserController(UserAdminService userAdminService,
                                  @Value("${internal.api-key}") String apiKey) {
        // Fail-fast: сервіс не стартує з порожнім/слабким internal-ключем.
        InternalApiKey.requireStrong(apiKey);
        this.userAdminService = userAdminService;
        this.expectedApiKey = apiKey.getBytes(StandardCharsets.UTF_8);
    }

    @GetMapping
    public ResponseEntity<List<UserSummaryResponse>> list(
            @RequestHeader("X-Internal-Api-Key") String apiKey,
            @RequestParam List<Long> ids
    ) {
        verifyApiKey(apiKey);
        return ResponseEntity.ok(userAdminService.listUsersByIds(ids));
    }

    @PatchMapping("/{id}")
    public ResponseEntity<UserSummaryResponse> update(
            @RequestHeader("X-Internal-Api-Key") String apiKey,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserProfileRequest request
    ) {
        verifyApiKey(apiKey);
        return ResponseEntity.ok(userAdminService.updateProfile(id, request));
    }

    private void verifyApiKey(String apiKey) {
        if (!MessageDigest.isEqual(expectedApiKey, apiKey.getBytes(StandardCharsets.UTF_8))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Invalid internal API key");
        }
    }
}
