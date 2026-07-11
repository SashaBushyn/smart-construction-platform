package com.smartconstruction.document.config;

import io.minio.BucketExistsArgs;
import io.minio.MinioClient;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * Додає стан MinIO у /actuator/health (ключ "minio"). Перевіряє реальну доступність
 * сховища - пінгуємо через bucketExists, щоб health відображав, чи справді сервіс
 * може працювати з файлами, а не лише що застосунок піднявся.
 */
@Component
public class MinioHealthIndicator implements HealthIndicator {

    private final MinioClient minioClient;
    private final MinioProperties properties;

    public MinioHealthIndicator(MinioClient minioClient, MinioProperties properties) {
        this.minioClient = minioClient;
        this.properties = properties;
    }

    @Override
    public Health health() {
        try {
            boolean exists = minioClient.bucketExists(
                    BucketExistsArgs.builder().bucket(properties.getBucket()).build());
            if (exists) {
                return Health.up()
                        .withDetail("bucket", properties.getBucket())
                        .build();
            }
            return Health.down()
                    .withDetail("bucket", properties.getBucket())
                    .withDetail("reason", "bucket does not exist")
                    .build();
        } catch (Exception ex) {
            return Health.down(ex)
                    .withDetail("bucket", properties.getBucket())
                    .build();
        }
    }
}
