
package com.learnova.student.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.learnova.student.entity.Assignment;
import com.learnova.student.entity.AssignmentSubmission;
import com.learnova.student.entity.Student;
import com.learnova.student.repository.AssignmentRepository;
import com.learnova.student.repository.AssignmentSubmissionRepository;
import com.learnova.student.repository.AssignmentTargetRepository;
import com.learnova.student.repository.StudentRepository;

@Service
public class AssignmentSubmissionService {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final AssignmentTargetRepository targetRepository;
    private final StudentRepository studentRepository;
    private final Path uploadDirectory;

    public AssignmentSubmissionService(
            AssignmentRepository assignmentRepository,
            AssignmentSubmissionRepository submissionRepository,
            AssignmentTargetRepository targetRepository,
            StudentRepository studentRepository,
            Path uploadDirectory) {

        this.assignmentRepository = assignmentRepository;
        this.submissionRepository = submissionRepository;
        this.targetRepository = targetRepository;
        this.studentRepository = studentRepository;
        this.uploadDirectory = uploadDirectory;
    }

    // Check whether assignment is assigned to this student
    private boolean isAssignedToStudent(
            Assignment assignment, Integer studentId) {

        if (assignment.isAssignedToAll()) {
            return true;
        }

        return targetRepository.findByAssignmentId(
                assignment.getId())
                .stream()
                .anyMatch(target ->
                        target.getStudent().getId().equals(studentId));
    }

    // Student submits a document
    @Transactional
    public AssignmentSubmission submitDocument(
            Long assignmentId,
            String username,
            MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select your submission document");
        }

        if (file.getSize() > 10 * 1024 * 1024) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || !originalName.contains(".")) {
            throw new IllegalArgumentException("Invalid file name");
        }

        String extension = originalName.substring(
                originalName.lastIndexOf('.') + 1).toLowerCase();

        List<String> allowedExtensions = List.of(
                "pdf", "doc", "docx", "ppt", "pptx", "zip");

        if (!allowedExtensions.contains(extension)) {
            throw new IllegalArgumentException(
                    "Only PDF, DOC, DOCX, PPT, PPTX and ZIP files are allowed");
        }

        Assignment assignment = getAssignment(assignmentId);
        Student student = getStudent(username);

        checkAssignmentAccess(assignment, student);

        checkExistingSubmission(assignmentId, student.getId());

        String storedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadDirectory.resolve(storedName);

        try {
            Files.copy(file.getInputStream(), destination);

            AssignmentSubmission submission =
                    new AssignmentSubmission();

            submission.setAssignment(assignment);
            submission.setStudent(student);
            submission.setSubmissionType(
                    AssignmentSubmission.SubmissionType.DOCUMENT);
            submission.setFileName(originalName);
            submission.setFilePath(storedName);

            setSubmissionStatus(submission, assignment);

            try {
                return submissionRepository.save(submission);
            } catch (RuntimeException e) {
                Files.deleteIfExists(destination);
                throw e;
            }

        } catch (IOException e) {
            throw new RuntimeException(
                    "Could not save submission document", e);
        }
    }

    // Student submits a link
    @Transactional
    public AssignmentSubmission submitLink(
            Long assignmentId,
            String username,
            String link) {

        if (link == null || link.isBlank()) {
            throw new IllegalArgumentException(
                    "Submission link is required");
        }

        String trimmedLink = link.trim();

        if (!trimmedLink.matches("^https?://.+")) {
            throw new IllegalArgumentException(
                    "Enter a valid link starting with http:// or https://");
        }

        Assignment assignment = getAssignment(assignmentId);
        Student student = getStudent(username);

        checkAssignmentAccess(assignment, student);

        checkExistingSubmission(assignmentId, student.getId());

        AssignmentSubmission submission =
                new AssignmentSubmission();

        submission.setAssignment(assignment);
        submission.setStudent(student);
        submission.setSubmissionType(
                AssignmentSubmission.SubmissionType.LINK);
        submission.setSubmissionLink(trimmedLink);

        setSubmissionStatus(submission, assignment);

        return submissionRepository.save(submission);
    }

    // Get assignment
    private Assignment getAssignment(Long id) {
        return assignmentRepository.findById(id)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Assignment not found"));
    }

    // Get logged-in student
    private Student getStudent(String username) {
        return studentRepository.findByUserUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Student profile not found"));
    }

    // Verify assignment access
    private void checkAssignmentAccess(
            Assignment assignment, Student student) {

        if (!isAssignedToStudent(assignment, student.getId())) {
            throw new IllegalArgumentException(
                    "This assignment is not assigned to you");
        }

        if (assignment.getDeadline().isBefore(
                java.time.LocalDateTime.now())) {
            // Late submissions are allowed and marked LATE.
        }
    }

    // Prevent duplicate submissions
    private void checkExistingSubmission(
            Long assignmentId, Integer studentId) {

        if (submissionRepository
                .findByAssignmentIdAndStudentId(
                        assignmentId, studentId)
                .isPresent()) {

            throw new IllegalArgumentException(
                    "You have already submitted this assignment");
        }
    }

    // Set submitted or late status
    private void setSubmissionStatus(
            AssignmentSubmission submission,
            Assignment assignment) {

        if (java.time.LocalDateTime.now()
                .isAfter(assignment.getDeadline())) {

            submission.setStatus(
                    AssignmentSubmission.SubmissionStatus.LATE);

        } else {

            submission.setStatus(
                    AssignmentSubmission.SubmissionStatus.SUBMITTED);
        }
    }

    // Student: View own submissions
    public List<AssignmentSubmission> getMySubmissions(
            String username) {

        Student student = getStudent(username);

        return submissionRepository.findByStudentId(
                student.getId());
    }

    // Admin: View submissions for an assignment
    public List<AssignmentSubmission> getSubmissionsByAssignment(
            Long assignmentId) {

        if (!assignmentRepository.existsById(assignmentId)) {
            throw new IllegalArgumentException(
                    "Assignment not found");
        }

        return submissionRepository.findByAssignmentId(assignmentId);
    }

    // Admin: Review and grade submission
    @Transactional
    public AssignmentSubmission reviewSubmission(
            Long submissionId,
            Double marks,
            String feedback) {

        AssignmentSubmission submission =
                submissionRepository.findById(submissionId)
                .orElseThrow(() ->
                        new IllegalArgumentException(
                                "Submission not found"));

        if (marks != null && marks < 0) {
            throw new IllegalArgumentException(
                    "Marks cannot be negative");
        }

        submission.setMarksObtained(marks);
        submission.setFeedback(feedback);

        if (marks != null) {
            submission.setStatus(
                    AssignmentSubmission.SubmissionStatus.GRADED);
        } else {
            submission.setStatus(
                    AssignmentSubmission.SubmissionStatus.REVIEWED);
        }

        return submissionRepository.save(submission);
    }
}
