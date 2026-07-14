package com.smartconstruction.auth.auth;

import com.smartconstruction.auth.security.JwtService;
import com.smartconstruction.auth.user.User;
import com.smartconstruction.auth.user.UserRepository;
import com.smartconstruction.security.AuthenticatedUser;
import com.smartconstruction.security.InvalidTokenException;
import com.smartconstruction.security.JwtTokenValidator;
import com.smartconstruction.security.Role;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtTokenValidator jwtTokenValidator;
    private final InvitationClient invitationClient;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            JwtTokenValidator jwtTokenValidator,
            InvitationClient invitationClient
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtTokenValidator = jwtTokenValidator;
        this.invitationClient = invitationClient;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        // Публічна реєстрація призначена для власників workspace. Роль OWNER
        // зберігається у project-service, а MANAGER дає доступ до робочого UI.
        return createUser(request.email(), request.password(), request.fullName(), Role.MANAGER);
    }

    @Transactional
    public RegisterResponse registerFromInvitation(InviteRegisterRequest request) {
        invitationClient.validate(request.invitationToken(), request.email());
        return createUser(request.email(), request.password(), request.fullName(), Role.WORKER);
    }

    private RegisterResponse createUser(String email, String password, String fullName, Role role) {
        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyExistsException(normalizedEmail);
        }

        User user = new User(
                normalizedEmail,
                passwordEncoder.encode(password),
                fullName.trim(),
                role
        );

        User saved = userRepository.save(user);

        return new RegisterResponse(
                saved.getId(),
                saved.getEmail(),
                saved.getFullName(),
                saved.getRole(),
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .filter(User::isEnabled)
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        String accessToken = jwtService.generateAccessToken(user);
        String refreshToken = jwtService.generateRefreshToken(user);

        return new LoginResponse(accessToken, refreshToken, "Bearer", jwtService.getAccessTokenTtlSeconds());
    }

    @Transactional(readOnly = true)
    public RefreshResponse refresh(RefreshRequest request) {
        AuthenticatedUser tokenOwner = jwtTokenValidator.validateRefreshToken(request.refreshToken());

        User user = userRepository.findById(tokenOwner.userId())
                .filter(User::isEnabled)
                .orElseThrow(() -> new InvalidTokenException("Invalid refresh token"));

        String accessToken = jwtService.generateAccessToken(user);

        return new RefreshResponse(accessToken, "Bearer", jwtService.getAccessTokenTtlSeconds());
    }
}
