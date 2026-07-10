package com.smartconstruction.task.config;

import com.smartconstruction.task.client.AuthHeaderForwardingInterceptor;
import org.springframework.boot.web.client.ClientHttpRequestFactories;
import org.springframework.boot.web.client.ClientHttpRequestFactorySettings;
import org.springframework.cloud.client.loadbalancer.LoadBalanced;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

import java.time.Duration;

@Configuration
public class RestClientConfig {

    @Bean
    @LoadBalanced
    public RestClient.Builder loadBalancedRestClientBuilder(AuthHeaderForwardingInterceptor authHeaderForwardingInterceptor) {
        // базовий таймаут, щоб виклик до недоступного сервісу фейлився швидко,
        // а не висів нескінченно (повноцінний resilience/circuit-breaker - Phase 7)
        ClientHttpRequestFactorySettings settings = ClientHttpRequestFactorySettings.DEFAULTS
                .withConnectTimeout(Duration.ofSeconds(3))
                .withReadTimeout(Duration.ofSeconds(3));

        return RestClient.builder()
                .requestFactory(ClientHttpRequestFactories.get(settings))
                .requestInterceptor(authHeaderForwardingInterceptor);
    }
}
