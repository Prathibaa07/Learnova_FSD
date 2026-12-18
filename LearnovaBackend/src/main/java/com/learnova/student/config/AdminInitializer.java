
package com.learnova.student.config;

import java.time.LocalDateTime;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.learnova.student.entity.Role;
import com.learnova.student.entity.User;
import com.learnova.student.repository.UserRepository;

@Configuration
public class AdminInitializer {

    @Bean
    CommandLineRunner createAdmin(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {

        return args -> {

            if (!userRepository.existsByUsername("admin")) {

                User admin = new User();

                admin.setUsername("admin");
                admin.setEmail("admin@learnova.com");

                admin.setPasswordHash(
                    passwordEncoder.encode("Admin@12345")
                );

                admin.setRole(Role.ADMIN);
                admin.setCreatedAt(LocalDateTime.now());

                userRepository.save(admin);

                System.out.println("Admin account created successfully!");
            }
        };
    }
}
