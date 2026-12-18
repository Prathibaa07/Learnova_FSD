
package com.learnova.student.controller;

import java.nio.file.Path;

import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import com.learnova.student.entity.Assignment;
import com.learnova.student.entity.AssignmentSubmission;
import com.learnova.student.entity.Student;

import com.learnova.student.repository.AssignmentRepository;
import com.learnova.student.repository.AssignmentTargetRepository;
import com.learnova.student.repository.AssignmentSubmissionRepository;
import com.learnova.student.repository.StudentRepository;

@RestController
public class AssignmentFileDownloadController {

    private final AssignmentRepository assignmentRepository;
    private final AssignmentTargetRepository targetRepository;
    private final AssignmentSubmissionRepository submissionRepository;
    private final StudentRepository studentRepository;
    private final Path uploadDirectory;

    public AssignmentFileDownloadController(
            AssignmentRepository assignmentRepository,
            AssignmentTargetRepository targetRepository,
            AssignmentSubmissionRepository submissionRepository,
            StudentRepository studentRepository,
            Path uploadDirectory) {

        this.assignmentRepository = assignmentRepository;
        this.targetRepository = targetRepository;
        this.submissionRepository = submissionRepository;
        this.studentRepository = studentRepository;
        this.uploadDirectory = uploadDirectory;
    }

    // Common secure file download method
    private ResponseEntity<Resource> download(
            String storedName, String originalName) {

        if (storedName == null || storedName.isBlank()) {
            return ResponseEntity.notFound().build();
        }

        Path filePath = uploadDirectory
                .resolve(storedName)
                .normalize();

        if (!filePath.startsWith(uploadDirectory.normalize())) {
            return ResponseEntity.badRequest().build();
        }

        Resource resource = new FileSystemResource(filePath);

        if (!resource.exists() || !resource.isReadable()) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .header(
                    HttpHeaders.CONTENT_DISPOSITION,
                    ContentDisposition.attachment()
                        .filename(originalName)
                        .build()
                        .toString()
                )
                .body(resource);
    }

    // ADMIN: Download assignment reference document
    @GetMapping("/api/assignments/{id}/reference-file")
    public ResponseEntity<Resource> adminReferenceDownload(
            @PathVariable Long id) {

        Assignment assignment = assignmentRepository.findById(id)
                .orElse(null);

        if (assignment == null) {
            return ResponseEntity.notFound().build();
        }

        return download(
                assignment.getReferenceFilePath(),
                assignment.getReferenceFileName()
        );
    }

    // STUDENT: Download reference document of their assignment
    @GetMapping("/api/student/assignments/{id}/reference-file")
    public ResponseEntity<Resource> studentReferenceDownload(
            @PathVariable Long id,
            Authentication authentication) {

        Assignment assignment = assignmentRepository.findById(id)
                .orElse(null);

        if (assignment == null) {
            return ResponseEntity.notFound().build();
        }

        Student student = studentRepository
                .findByUserUsername(authentication.getName())
                .orElse(null);

        if (student == null) {
            return ResponseEntity.notFound().build();
        }

        boolean assigned = assignment.isAssignedToAll()
                || targetRepository.findByAssignmentId(id)
                    .stream()
                    .anyMatch(target ->
                        target.getStudent().getId()
                            .equals(student.getId()));

        if (!assigned) {
            return ResponseEntity.notFound().build();
        }

        return download(
                assignment.getReferenceFilePath(),
                assignment.getReferenceFileName()
        );
    }

    // ADMIN: Download any student's submitted document
    @GetMapping("/api/assignments/submissions/{id}/file")
    public ResponseEntity<Resource> adminSubmissionDownload(
            @PathVariable Long id) {

        AssignmentSubmission submission =
                submissionRepository.findById(id).orElse(null);

        if (submission == null) {
            return ResponseEntity.notFound().build();
        }

        return download(
                submission.getFilePath(),
                submission.getFileName()
        );
    }

    // STUDENT: Download only their own submitted document
    @GetMapping("/api/student/assignments/submissions/{id}/file")
    public ResponseEntity<Resource> studentSubmissionDownload(
            @PathVariable Long id,
            Authentication authentication) {

        AssignmentSubmission submission =
                submissionRepository.findById(id).orElse(null);

        if (submission == null) {
            return ResponseEntity.notFound().build();
        }

        Student student = studentRepository
                .findByUserUsername(authentication.getName())
                .orElse(null);

        if (student == null ||
                !submission.getStudent().getId()
                    .equals(student.getId())) {

            return ResponseEntity.notFound().build();
        }

        return download(
                submission.getFilePath(),
                submission.getFileName()
        );
    }
}
