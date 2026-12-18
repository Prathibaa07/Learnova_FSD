
package com.learnova.student.config;

import java.nio.file.Path;
import java.nio.file.Paths;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FileStorageConfig {

    @Bean
    public Path uploadDirectory() {

        Path path = Paths.get("uploads").toAbsolutePath();

        try {
            java.nio.file.Files.createDirectories(path);
        } catch (java.io.IOException e) {
            throw new RuntimeException(
                "Could not create upload directory", e
            );
        }

        return path;
    }
}
