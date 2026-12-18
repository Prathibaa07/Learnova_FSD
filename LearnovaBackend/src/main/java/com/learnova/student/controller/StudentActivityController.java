
package com.learnova.student.controller;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.learnova.student.entity.LoginHistory;
import com.learnova.student.repository.LoginHistoryRepository;

@RestController
@RequestMapping("/api/student")
@CrossOrigin(origins = {
    "http://localhost:5500",
    "http://127.0.0.1:5500"
})
public class StudentActivityController {

    private final LoginHistoryRepository loginHistoryRepository;

    public StudentActivityController(
            LoginHistoryRepository loginHistoryRepository) {

        this.loginHistoryRepository = loginHistoryRepository;
    }

    // Update student activity
    @PostMapping("/heartbeat")
    public ResponseEntity<?> heartbeat(Authentication authentication) {

        String username = authentication.getName();

        Optional<LoginHistory> history =
                loginHistoryRepository
                .findFirstByUserUsernameAndActiveTrueOrderByLoginTimeDesc(
                        username);

        if (history.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("No active login session found");
        }

        LoginHistory login = history.get();

        login.setLastSeen(LocalDateTime.now());
        login.setActive(true);

        loginHistoryRepository.save(login);

        return ResponseEntity.ok("Student activity updated");
    }

    // Record student logout
    @PostMapping("/logout")
    public ResponseEntity<?> logout(Authentication authentication) {

        String username = authentication.getName();

        Optional<LoginHistory> history =
                loginHistoryRepository
                .findFirstByUserUsernameAndActiveTrueOrderByLoginTimeDesc(
                        username);

        if (history.isEmpty()) {
            return ResponseEntity.ok("No active session found");
        }

        LoginHistory login = history.get();

        LocalDateTime now = LocalDateTime.now();

        login.setLastSeen(now);
        login.setLogoutTime(now);
        login.setActive(false);

        loginHistoryRepository.save(login);

        return ResponseEntity.ok("Student logged out successfully");
    }
}
