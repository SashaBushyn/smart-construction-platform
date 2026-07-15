package com.smartconstruction.task.config;

import com.smartconstruction.security.JwtAuthenticationFilter;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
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
                        // /error - permitAll (Boot forward-ить сюди після sendError(), internal
                        // forward без токена інакше підмінить 403 на 401, вже ловили цей баг)
                        .requestMatchers("/actuator/**", "/error").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/tasks/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        .requestMatchers(HttpMethod.PUT, "/api/tasks/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        // Зміну статусу дозволено й WORKER (сервіс перевіряє, що це його задача)
                        .requestMatchers(HttpMethod.PATCH, "/api/tasks/*/status").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        // WORKER може забрати незайняту задачу на себе; сервіс перевіряє умови.
                        .requestMatchers(HttpMethod.PATCH, "/api/tasks/*/assign").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        // Завершення/повернення задачі (чек-лист): WORKER-учасник проєкту теж.
                        .requestMatchers(HttpMethod.PATCH, "/api/tasks/*/complete").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        .requestMatchers(HttpMethod.PATCH, "/api/tasks/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/tasks/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) ->
                        response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
