package com.smartconstruction.project.config;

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
                        // /error має бути permitAll: Boot forward-ить сюди після sendError(),
                        // і цей internal forward не несе токен - інакше під час запиту від
                        // не-адміна на write-ендпоінт 403 підміняється на 401 (вже ловили цей
                        // баг в auth-service)
                        .requestMatchers("/actuator/**", "/error").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/invitations/*").permitAll()
                        .requestMatchers(HttpMethod.PUT, "/api/companies/current").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.GET, "/api/companies/current/team").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.PATCH, "/api/companies/current/members/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/companies/current/invitations").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.POST, "/api/projects/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .requestMatchers(HttpMethod.PUT, "/api/projects/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        // Передача проєкту іншому менеджеру - лише ADMIN/HEAD_MANAGER
                        .requestMatchers(HttpMethod.PATCH, "/api/projects/*/manager").hasAnyRole("ADMIN", "HEAD_MANAGER")
                        .requestMatchers(HttpMethod.DELETE, "/api/projects/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) ->
                        response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
