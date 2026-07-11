package com.smartconstruction.document.config;

import io.minio.BucketExistsArgs;
import io.minio.MakeBucketArgs;
import io.minio.MinioClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.event.EventListener;

@Configuration
@EnableConfigurationProperties(MinioProperties.class)
public class MinioConfig {

    private static final Logger log = LoggerFactory.getLogger(MinioConfig.class);

    private final MinioProperties properties;

    public MinioConfig(MinioProperties properties) {
        this.properties = properties;
    }

    @Bean
    public MinioClient minioClient() {
        return MinioClient.builder()
                .endpoint(properties.getEndpoint())
                .credentials(properties.getAccessKey(), properties.getSecretKey())
                .build();
    }

    /**
     * Bootstrap-ить bucket при старті, якщо його ще нема. Робимо це після повного старту
     * застосунку (ApplicationReadyEvent), щоб проблема з MinIO не завалювала весь контекст,
     * а лишень логувалась - health-indicator однаково покаже, що MinIO недоступний.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void ensureBucketExists() {
        MinioClient client = minioClient();
        try {
            boolean exists = client.bucketExists(BucketExistsArgs.builder().bucket(properties.getBucket()).build());
            if (!exists) {
                client.makeBucket(MakeBucketArgs.builder().bucket(properties.getBucket()).build());
                log.info("Created MinIO bucket '{}'", properties.getBucket());
            } else {
                log.info("MinIO bucket '{}' already exists", properties.getBucket());
            }
        } catch (Exception ex) {
            log.error("Failed to ensure MinIO bucket '{}' exists: {}", properties.getBucket(), ex.getMessage());
        }
    }
}
