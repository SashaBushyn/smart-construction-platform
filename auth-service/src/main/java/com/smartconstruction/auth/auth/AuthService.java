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

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final JwtTokenValidator jwtTokenValidator;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            JwtTokenValidator jwtTokenValidator
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.jwtTokenValidator = jwtTokenValidator;
    }

    @Transactional
    public RegisterResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new EmailAlreadyExistsException(request.email());
        }

        // Публічна реєстрація призначена для власників workspace. Роль OWNER
        // зберігається у project-service, а MANAGER дає доступ до робочого UI.
        User user = new User(
                request.email(),
                passwordEncoder.encode(request.password()),
                request.fullName(),
                Role.MANAGER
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
