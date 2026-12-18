
package com.learnova.student;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.learnova.student.entity.Student;
import com.learnova.student.entity.Attendance;
import com.learnova.student.entity.Marks;
import com.learnova.student.entity.Notification;

import com.learnova.student.repository.StudentRepository;
import com.learnova.student.repository.SubjectRepository;
import com.learnova.student.repository.AttendanceRepository;
import com.learnova.student.repository.MarksRepository;
import com.learnova.student.repository.NotificationRepository;

@RestController
@RequestMapping("/api/student")
public class StudentDashboardController {

    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final AttendanceRepository attendanceRepository;
    private final MarksRepository marksRepository;
    private final NotificationRepository notificationRepository;

    public StudentDashboardController(
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            AttendanceRepository attendanceRepository,
            MarksRepository marksRepository,
            NotificationRepository notificationRepository) {

        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.attendanceRepository = attendanceRepository;
        this.marksRepository = marksRepository;
        this.notificationRepository = notificationRepository;
        
    }

    // Student Profile
    @GetMapping("/dashboard")
    public ResponseEntity<Map<String, Object>> getStudentDashboard(
            Authentication authentication) {

        String username = authentication.getName();

        Optional<Student> result =
                studentRepository.findByUserUsername(username);

        if (result.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Student student = result.get();

        Map<String, Object> response = new HashMap<>();

        response.put("id", student.getId());
        response.put("fullName", student.getFullName());
        response.put("email", student.getEmail());
        response.put("department", student.getDepartment());
        response.put("yearOfStudy", student.getYearOfStudy());

        return ResponseEntity.ok(response);
    }

    // Student Own Attendance
    @GetMapping("/attendance")
    public ResponseEntity<List<Attendance>> getMyAttendance(
            Authentication authentication) {

        String username = authentication.getName();

        Optional<Student> result =
                studentRepository.findByUserUsername(username);

        if (result.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Integer studentId = result.get().getId();

        List<Attendance> attendance =
                attendanceRepository.findByStudentId(studentId);

        return ResponseEntity.ok(attendance);
    }

    // Student Own Marks
    @GetMapping("/marks")
    public ResponseEntity<List<Map<String, Object>>> getMyMarks(
            Authentication authentication) {

        String username = authentication.getName();

        Optional<Student> result =
                studentRepository.findByUserUsername(username);

        if (result.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Integer studentId = result.get().getId();

        List<Marks> marksList =
                marksRepository.findByStudentId(studentId);

        List<Map<String, Object>> response = marksList.stream()
                .map(mark -> {

                    Map<String, Object> item = new HashMap<>();

                    item.put("id", mark.getId());
                    item.put("examName", mark.getExamName());
                    item.put("examDate", mark.getExamDate());
                    item.put("totalMarks", mark.getTotalMarks());
                    item.put("obtainedMarks", mark.getObtainedMarks());

                    if (mark.getSubject() != null) {
                        item.put("subjectName",
                                mark.getSubject().getSubjectName());

                        item.put("subjectCode",
                                mark.getSubject().getSubjectCode());
                    } else {
                        item.put("subjectName", "N/A");
                        item.put("subjectCode", "N/A");
                    }

                    BigDecimal total = mark.getTotalMarks();
                    BigDecimal obtained = mark.getObtainedMarks();

                    BigDecimal percentage = BigDecimal.ZERO;

                    if (total != null && obtained != null
                            && total.compareTo(BigDecimal.ZERO) > 0) {

                        percentage = obtained
                                .multiply(BigDecimal.valueOf(100))
                                .divide(total, 2, RoundingMode.HALF_UP);
                    }

                    item.put("percentage", percentage);

                    return item;

                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // Student Own Notifications
    @GetMapping("/notifications")
    public ResponseEntity<List<Map<String, Object>>> getMyNotifications(
            Authentication authentication) {

        String username = authentication.getName();

        List<Notification> notifications =
                notificationRepository
                .findByTargetUserUsernameOrderByCreatedAtDesc(username);

        List<Map<String, Object>> response = notifications.stream()
                .map(notification -> {

                    Map<String, Object> item = new HashMap<>();

                    item.put("id", notification.getId());
                    item.put("title", notification.getTitle());
                    item.put("message", notification.getMessage());
                    item.put("isRead", notification.getIsRead());
                    item.put("createdAt", notification.getCreatedAt());

                    return item;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    // Mark student's own notification as read
    @PutMapping("/notifications/{id}/read")
    public ResponseEntity<?> markNotificationAsRead(
            @PathVariable Long id,
            Authentication authentication) {

        String username = authentication.getName();

        Optional<Notification> result =
                notificationRepository.findById(id);

        if (result.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Notification notification = result.get();

        if (notification.getTargetUser() == null ||
                !notification.getTargetUser().getUsername().equals(username)) {

            return ResponseEntity.status(403).body("Access denied");
        }

        notification.setIsRead(true);
        notificationRepository.save(notification);

        return ResponseEntity.ok("Notification marked as read");
    }

    // Student Own Subjects
    @GetMapping("/subjects")
    public ResponseEntity<List<Map<String, Object>>> getMySubjects() {

        List<Map<String, Object>> response = subjectRepository.findAll()
                .stream()
                .map(subject -> {
                    Map<String, Object> item = new HashMap<>();

                    item.put("id", subject.getId());
                    item.put("subjectCode", subject.getSubjectCode());
                    item.put("subjectName", subject.getSubjectName());
                    item.put("department", subject.getDepartment());
                    item.put("semester", subject.getSemester());

                    return item;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

}