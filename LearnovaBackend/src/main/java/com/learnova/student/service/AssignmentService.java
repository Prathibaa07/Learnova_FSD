
package com.learnova.student.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.Set;
import java.util.stream.Collectors;

import java.io.FileNotFoundException;
import java.io.InputStream;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.learnova.student.entity.Assignment;
import com.learnova.student.entity.AssignmentTarget;
import com.learnova.student.entity.Student;
import com.learnova.student.entity.Subject;
import com.learnova.student.entity.User;

import com.learnova.student.repository.AssignmentRepository;
import com.learnova.student.repository.AssignmentTargetRepository;
import com.learnova.student.repository.StudentRepository;
import com.learnova.student.repository.SubjectRepository;
import com.learnova.student.repository.UserRepository;

@Service
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentTargetRepository targetRepository;
    private final StudentRepository studentRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final Path uploadDirectory;

    public AssignmentService(
            AssignmentRepository assignmentRepository,
            AssignmentTargetRepository targetRepository,
            StudentRepository studentRepository,
            SubjectRepository subjectRepository,
            UserRepository userRepository,
            Path uploadDirectory) {

        this.assignmentRepository = assignmentRepository;
        this.targetRepository = targetRepository;
        this.studentRepository = studentRepository;
        this.subjectRepository = subjectRepository;
        this.userRepository = userRepository;
        this.uploadDirectory = uploadDirectory;
    }

    // Create assignment and assign it to students
    @Transactional
    public Assignment createAssignment(
            String title,
            String description,
            Long subjectId,
            LocalDateTime deadline,
            boolean assignedToAll,
            List<Integer> studentIds,
            String username,
            MultipartFile referenceFile) {

        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("Assignment title is required");
        }

        if (deadline == null || !deadline.isAfter(LocalDateTime.now())) {
            throw new IllegalArgumentException("Please select a future deadline");
        }

        Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Subject not found"));

        User admin = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Admin not found"));

        List<Student> selectedStudents = new ArrayList<>();

        if (!assignedToAll) {

            if (studentIds == null || studentIds.isEmpty()) {
                throw new IllegalArgumentException(
                        "Select at least one student");
            }

            selectedStudents = studentRepository.findAllById(studentIds);

            if (selectedStudents.size() != studentIds.size()) {
                throw new IllegalArgumentException(
                        "One or more selected students do not exist");
            }
        }

        Assignment assignment = new Assignment();

        assignment.setTitle(title.trim());
        assignment.setDescription(description);
        assignment.setSubject(subject);
        assignment.setDeadline(deadline);
        assignment.setCreatedBy(admin);
        assignment.setAssignedToAll(assignedToAll);

        Path savedFile = null;

        try {

            // Save optional reference document
            if (referenceFile != null && !referenceFile.isEmpty()) {

                if (referenceFile.getSize() > 10 * 1024 * 1024) {
                    throw new IllegalArgumentException(
                            "Reference file must not exceed 10 MB");
                }

                String originalName = referenceFile.getOriginalFilename();

                if (originalName == null ||
                        !originalName.contains(".")) {
                    throw new IllegalArgumentException(
                            "Invalid reference file");
                }

                String extension = originalName.substring(
                        originalName.lastIndexOf('.') + 1)
                        .toLowerCase();

                List<String> allowedExtensions = List.of(
                        "pdf", "doc", "docx", "ppt", "pptx");

                if (!allowedExtensions.contains(extension)) {
                    throw new IllegalArgumentException(
                            "Only PDF, DOC, DOCX, PPT and PPTX are allowed");
                }

                String storedName = UUID.randomUUID() + "." + extension;

                savedFile = uploadDirectory.resolve(storedName);

                Files.copy(referenceFile.getInputStream(), savedFile);

                assignment.setReferenceFileName(originalName);
                assignment.setReferenceFilePath(storedName);
            }

            Assignment savedAssignment =
                    assignmentRepository.save(assignment);

            // Save individual student targets
            if (!assignedToAll) {

                List<AssignmentTarget> targets = new ArrayList<>();

                for (Student student : selectedStudents) {
                    targets.add(
                            new AssignmentTarget(savedAssignment, student));
                }

                targetRepository.saveAll(targets);
            }

            return savedAssignment;

        } catch (IOException e) {

            throw new RuntimeException(
                    "Could not upload reference document", e);

        } catch (RuntimeException e) {

            if (savedFile != null) {
                try {
                    Files.deleteIfExists(savedFile);
                } catch (IOException ignored) {
                }
            }

            throw e;
        }
    }

    // Admin: Get all assignments
    public List<Assignment> getAllAssignments() {
        return assignmentRepository.findAllByOrderByCreatedAtDesc();
    }

    // Student: Get assignments assigned to that student
    @Transactional(readOnly = true)
    public List<Assignment> getAssignmentsForStudent(Integer studentId) {

        List<Assignment> allAssignments =
                assignmentRepository.findAll();

        List<AssignmentTarget> targets =
                targetRepository.findByStudentId(studentId);

        Set<Long> assignedIds = targets.stream()
                .map(target -> target.getAssignment().getId())
                .collect(Collectors.toSet());

        return allAssignments.stream()
                .filter(assignment ->
                        assignment.isAssignedToAll() ||
                        assignedIds.contains(assignment.getId()))
                .toList();
    }

    // Get assignment by ID
    public Assignment getAssignmentById(Long id) {

        return assignmentRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Assignment not found"));
    }

@Transactional(readOnly = true)
public List<Assignment> getAssignmentsForStudentByUsername(
        String username) {

    Student student = studentRepository
            .findByUserUsername(username)
            .orElseThrow(() ->
                    new IllegalArgumentException(
                            "Student profile not found"));

    return getAssignmentsForStudent(student.getId());
}

public byte[] downloadReferenceFile(Long assignmentId) {

    Assignment assignment = getAssignmentById(assignmentId);

    String storedName = assignment.getReferenceFilePath();

    if (storedName == null || storedName.isBlank()) {
        throw new IllegalArgumentException(
                "No reference document available");
    }

    try {
        Path filePath = uploadDirectory.resolve(storedName)
                .normalize();

        if (!filePath.startsWith(uploadDirectory.normalize())) {
            throw new IllegalArgumentException("Invalid file path");
        }

        if (!Files.exists(filePath)) {
            throw new IllegalArgumentException(
                    "Reference document not found");
        }

        return Files.readAllBytes(filePath);

    } catch (IOException e) {
        throw new RuntimeException(
                "Unable to download reference document", e);
    }
}

}


