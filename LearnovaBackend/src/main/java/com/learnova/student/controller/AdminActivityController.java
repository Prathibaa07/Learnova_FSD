
package com.learnova.student.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.learnova.student.entity.LoginHistory;
import com.learnova.student.entity.Role;
import com.learnova.student.repository.LoginHistoryRepository;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = {
    "http://localhost:5500",
    "http://127.0.0.1:5500"
})
public class AdminActivityController {

    private final LoginHistoryRepository loginHistoryRepository;

    public AdminActivityController(
            LoginHistoryRepository loginHistoryRepository) {

        this.loginHistoryRepository = loginHistoryRepository;
    }

    @GetMapping("/student-activity")
    public ResponseEntity<?> getStudentActivity() {

        LocalDateTime now = LocalDateTime.now();

        List<LoginHistory> histories =
                loginHistoryRepository.findAllByOrderByLoginTimeDesc();

        List<Map<String, Object>> result = histories.stream()
                .filter(history ->
                        history.getUser().getRole() == Role.STUDENT)
                .map(history -> {

                    boolean online = history.isActive()
                            && history.getLastSeen() != null
                            && history.getLastSeen().isAfter(
                                    now.minusSeconds(90));

                    Map<String, Object> data = new java.util.HashMap<>();

                    data.put("username", history.getUser().getUsername());
                    data.put("studentEmail", history.getUser().getEmail());
                    data.put("loginTime", history.getLoginTime());
                    data.put("logoutTime", history.getLogoutTime());
                    data.put("lastSeen", history.getLastSeen());
                    data.put("status", online ? "ONLINE" : "OFFLINE");

                    return data;
                })
                .toList();

        return ResponseEntity.ok(result);
    }
    @GetMapping("/test")
    public ResponseEntity<String> test() {
        return ResponseEntity.ok("Admin activity controller reached");
    }
}
