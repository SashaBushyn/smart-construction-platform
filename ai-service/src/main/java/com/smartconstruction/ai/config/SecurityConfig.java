package com.smartconstruction.ai.config;

import com.smartconstruction.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            JwtAuthenticationFilter jwtAuthenticationFilter
    ) throws Exception {
        http
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        // /error - permitAll (Boot forward-ить сюди після sendError(); без цього
                        // internal forward без токена підмінює 403 на 401)
                        .requestMatchers("/actuator/**", "/error").permitAll()
                        // ШІ-асистент лише формує чернетки; фактичне створення етапів/задач
                        // робиться фронтом через task/project-service з їх власною авторизацією.
                        // WORKER теж має доступ (створює задачі зі свого дашборда); нові етапи
                        // фронт для WORKER не пропонує, бо їх створення - лише для менеджерів.
                        .requestMatchers("/api/ai/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) ->
                        response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
