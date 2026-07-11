package com.smartconstruction.document.storage;

import com.smartconstruction.document.config.MinioProperties;
import io.minio.GetObjectArgs;
import io.minio.PutObjectArgs;
import io.minio.RemoveObjectArgs;
import io.minio.MinioClient;
import org.springframework.stereotype.Service;

import java.io.InputStream;

@Service
public class MinioStorageService {

    private final MinioClient minioClient;
    private final MinioProperties properties;

    public MinioStorageService(MinioClient minioClient, MinioProperties properties) {
        this.minioClient = minioClient;
        this.properties = properties;
    }

    /**
     * Стрімить дані у MinIO під заданим ключем. partSize=-1 з відомим objectSize дозволяє
     * SDK завантажувати одним запитом без буферизації всього файлу в пам'ять.
     */
    public void store(String storageKey, InputStream inputStream, long size, String contentType) {
        try {
            minioClient.putObject(PutObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(storageKey)
                    .stream(inputStream, size, -1)
                    .contentType(contentType != null ? contentType : "application/octet-stream")
                    .build());
        } catch (Exception ex) {
            throw new StorageException("Failed to store object " + storageKey, ex);
        }
    }

    public InputStream retrieve(String storageKey) {
        try {
            return minioClient.getObject(GetObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(storageKey)
                    .build());
        } catch (Exception ex) {
            throw new StorageException("Failed to retrieve object " + storageKey, ex);
        }
    }

    public void delete(String storageKey) {
        try {
            minioClient.removeObject(RemoveObjectArgs.builder()
                    .bucket(properties.getBucket())
                    .object(storageKey)
                    .build());
        } catch (Exception ex) {
            throw new StorageException("Failed to delete object " + storageKey, ex);
        }
    }
}
