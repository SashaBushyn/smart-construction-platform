package com.smartconstruction.document.config;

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
                        // /error - permitAll (той самий 401-vs-403 патерн, що й в інших сервісах)
                        .requestMatchers("/actuator/**", "/error").permitAll()
                        // завантаження: менеджери будь-куди; WORKER теж дозволено на рівні ролі,
                        // але сервіс перевіряє, що він учасник проєкту. Читання/скачування -
                        // будь-який автентифікований (напр. замовник дивиться акти)
                        .requestMatchers(HttpMethod.POST, "/api/documents/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER", "WORKER")
                        .requestMatchers(HttpMethod.DELETE, "/api/documents/**").hasAnyRole("ADMIN", "HEAD_MANAGER", "MANAGER")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex.authenticationEntryPoint((request, response, authException) ->
                        response.sendError(HttpServletResponse.SC_UNAUTHORIZED)))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }
}
