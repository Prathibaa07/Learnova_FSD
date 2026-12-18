
package com.learnova.student.controller;

import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.learnova.student.dto.LoginRequest;
import com.learnova.student.dto.AuthResponse;
import com.learnova.student.entity.LoginHistory;
import com.learnova.student.entity.Role;
import com.learnova.student.entity.Student;
import com.learnova.student.entity.User;
import com.learnova.student.repository.LoginHistoryRepository;
import com.learnova.student.repository.StudentRepository;
import com.learnova.student.repository.UserRepository;
import com.learnova.student.service.JwtService;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = {
    "http://localhost:3000",
    "http://localhost:5500",
    "http://127.0.0.1:5500"
})
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final LoginHistoryRepository loginHistoryRepository;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    public AuthController(
            AuthenticationManager authenticationManager,
            UserRepository userRepository,
            StudentRepository studentRepository,
            LoginHistoryRepository loginHistoryRepository,
            JwtService jwtService,
            PasswordEncoder passwordEncoder) {

        this.authenticationManager = authenticationManager;
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.loginHistoryRepository = loginHistoryRepository;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest request) {

        try {
            authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                    request.getUsername(),
                    request.getPassword()
                )
            );

            User user = userRepository.findByUsername(request.getUsername())
                    .orElseThrow();

            String token = jwtService.generateToken(
                    user.getUsername(),
                    user.getRole().name()
            );

            LocalDateTime now = LocalDateTime.now();

            LoginHistory history = new LoginHistory();
            history.setUser(user);
            history.setLoginTime(now);
            history.setLastSeen(now);
            history.setActive(true);

            loginHistoryRepository.save(history);

            AuthResponse response = new AuthResponse();
            response.setUsername(user.getUsername());
            response.setRole(user.getRole().name());
            response.setToken(token);
            response.setMessage("Login successful");

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            return ResponseEntity
                    .status(HttpStatus.UNAUTHORIZED)
                    .body("Invalid username or password");
        }
    }

    @PostMapping("/student/register")
    public ResponseEntity<?> registerStudent(
            @RequestBody StudentRegistrationRequest request) {

        if (userRepository.existsByUsername(request.getUsername())) {
            return ResponseEntity.badRequest()
                    .body("Username already exists");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            return ResponseEntity.badRequest()
                    .body("Email already registered");
        }

        Student student = studentRepository.findByEmail(request.getEmail())
                .orElse(null);

        if (student == null) {
            return ResponseEntity.badRequest()
                    .body("No student record found with this email");
        }

        if (student.getUser() != null) {
            return ResponseEntity.badRequest()
                    .body("This student already has a login account");
        }

        User user = new User();
        user.setUsername(request.getUsername());
        user.setEmail(request.getEmail());
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword())
        );
        user.setRole(Role.STUDENT);
        user.setCreatedAt(LocalDateTime.now());

        userRepository.save(user);

        student.setUser(user);
        studentRepository.save(student);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body("Student account created successfully");
    }

    public static class StudentRegistrationRequest {

        private String username;
        private String email;
        private String password;

        public String getUsername() {
            return username;
        }

        public void setUsername(String username) {
            this.username = username;
        }

        public String getEmail() {
            return email;
        }

        public void setEmail(String email) {
            this.email = email;
        }

        public String getPassword() {
            return password;
        }

        public void setPassword(String password) {
            this.password = password;
        }
    }
}
