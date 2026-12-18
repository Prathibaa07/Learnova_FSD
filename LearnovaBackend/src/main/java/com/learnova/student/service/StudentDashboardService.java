
package com.learnova.student.service;

import org.springframework.stereotype.Service;

import com.learnova.student.dto.StudentDashboardResponse;
import com.learnova.student.entity.Student;
import com.learnova.student.repository.StudentRepository;

@Service
public class StudentDashboardService {

    private final StudentRepository studentRepository;

    public StudentDashboardService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public StudentDashboardResponse getMyProfile(String username) {

        Student student = studentRepository.findByUserUsername(username)
                .orElseThrow(() ->
                    new RuntimeException(
                        "Student profile not linked to this account"
                    )
                );

        return new StudentDashboardResponse(
                student.getId(),
                student.getFullName(),
                student.getEmail(),
                student.getDepartment(),
                student.getYearOfStudy()
        );
    }
}
