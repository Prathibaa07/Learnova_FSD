
package com.learnova.student.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ContentDisposition;

import com.learnova.student.entity.Assignment;
import com.learnova.student.entity.AssignmentSubmission;
import com.learnova.student.service.AssignmentService;
import com.learnova.student.service.AssignmentSubmissionService;

@RestController
@RequestMapping("/api/student/assignments")
public class StudentAssignmentController {

    private final AssignmentService assignmentService;
    private final AssignmentSubmissionService submissionService;

    public StudentAssignmentController(
            AssignmentService assignmentService,
            AssignmentSubmissionService submissionService) {

        this.assignmentService = assignmentService;
        this.submissionService = submissionService;
    }

    // Convert assignment into safe response data
    private Map<String, Object> assignmentToMap(
            Assignment assignment) {

        Map<String, Object> data = new HashMap<>();

        data.put("id", assignment.getId());
        data.put("title", assignment.getTitle());
        data.put("description", assignment.getDescription());
        data.put("deadline", assignment.getDeadline());
        data.put("createdAt", assignment.getCreatedAt());
        data.put("referenceFileName",
                assignment.getReferenceFileName());

        if (assignment.getSubject() != null) {
            data.put("subjectId", assignment.getSubject().getId());
            data.put("subjectName",
                    assignment.getSubject().getSubjectName());
        }

        return data;
    }

    // Convert submission into safe response data
    private Map<String, Object> submissionToMap(
            AssignmentSubmission submission) {

        Map<String, Object> data = new HashMap<>();

        data.put("id", submission.getId());
        data.put("assignmentId",
                submission.getAssignment().getId());
        data.put("submissionType", submission.getSubmissionType());
        data.put("fileName", submission.getFileName());
        data.put("submissionLink", submission.getSubmissionLink());
        data.put("submittedAt", submission.getSubmittedAt());
        data.put("status", submission.getStatus());
        data.put("marksObtained", submission.getMarksObtained());
        data.put("feedback", submission.getFeedback());

        return data;
    }

    // STUDENT: View own assignments
    @GetMapping
    public ResponseEntity<?> getMyAssignments(
            Authentication authentication) {

        try {

            List<Map<String, Object>> assignments =
                    assignmentService
                    .getAssignmentsForStudentByUsername(
                            authentication.getName())
                    .stream()
                    .map(this::assignmentToMap)
                    .toList();

            return ResponseEntity.ok(assignments);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // STUDENT: Submit document
    @PostMapping(
        value = "/{assignmentId}/submit-document",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> submitDocument(
            @PathVariable Long assignmentId,
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        try {

            AssignmentSubmission submission =
                    submissionService.submitDocument(
                            assignmentId,
                            authentication.getName(),
                            file
                    );

            return ResponseEntity.ok(
                    submissionToMap(submission));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // STUDENT: Submit link
    @PostMapping("/{assignmentId}/submit-link")
    public ResponseEntity<?> submitLink(
            @PathVariable Long assignmentId,
            @RequestBody Map<String, String> request,
            Authentication authentication) {

        try {

            AssignmentSubmission submission =
                    submissionService.submitLink(
                            assignmentId,
                            authentication.getName(),
                            request.get("link")
                    );

            return ResponseEntity.ok(
                    submissionToMap(submission));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // STUDENT: View own submissions
    @GetMapping("/my-submissions")
    public ResponseEntity<?> getMySubmissions(
            Authentication authentication) {

        try {

            List<Map<String, Object>> submissions =
                    submissionService
                    .getMySubmissions(authentication.getName())
                    .stream()
                    .map(this::submissionToMap)
                    .toList();

            return ResponseEntity.ok(submissions);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
 // STUDENT: Download assignment reference document
    @GetMapping("/{assignmentId}/reference-file")
    public ResponseEntity<byte[]> downloadReferenceFile(
            @PathVariable Long assignmentId,
            Authentication authentication) {

        try {
            // Verify that this assignment belongs to this student's assignments
            boolean assigned = assignmentService
                    .getAssignmentsForStudentByUsername(authentication.getName())
                    .stream()
                    .anyMatch(a -> a.getId().equals(assignmentId));

            if (!assigned) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            Assignment assignment =
                    assignmentService.getAssignmentById(assignmentId);

            byte[] file =
                    assignmentService.downloadReferenceFile(assignmentId);

            HttpHeaders headers = new HttpHeaders();

            headers.setContentType(MediaType.APPLICATION_OCTET_STREAM);

            headers.setContentDisposition(
                    ContentDisposition.attachment()
                            .filename(assignment.getReferenceFileName())
                            .build()
            );

            return new ResponseEntity<>(
                    file, headers, HttpStatus.OK);

        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
