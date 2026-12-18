
package com.learnova.student.controller;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.learnova.student.entity.Assignment;
import com.learnova.student.entity.AssignmentSubmission;
import com.learnova.student.service.AssignmentService;
import com.learnova.student.service.AssignmentSubmissionService;

@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentService assignmentService;
    private final AssignmentSubmissionService submissionService;

    public AssignmentController(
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
        data.put("assignedToAll", assignment.isAssignedToAll());

        if (assignment.getSubject() != null) {
            data.put("subjectId", assignment.getSubject().getId());
            data.put("subjectName",
                    assignment.getSubject().getSubjectName());
        }

        data.put("referenceFileName",
                assignment.getReferenceFileName());

        return data;
    }

    // Convert submission into safe response data
    private Map<String, Object> submissionToMap(
            AssignmentSubmission submission) {

        Map<String, Object> data = new HashMap<>();

        data.put("id", submission.getId());
        data.put("submissionType", submission.getSubmissionType());
        data.put("fileName", submission.getFileName());
        data.put("submissionLink", submission.getSubmissionLink());
        data.put("submittedAt", submission.getSubmittedAt());
        data.put("status", submission.getStatus());
        data.put("marksObtained", submission.getMarksObtained());
        data.put("feedback", submission.getFeedback());

        data.put("studentId", submission.getStudent().getId());
        data.put("studentName", submission.getStudent().getFullName());
        data.put("assignmentId",
                submission.getAssignment().getId());

        return data;
    }

    // ADMIN: Create assignment
    @PostMapping(
        value = "/create",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<?> createAssignment(
            @RequestParam String title,
            @RequestParam(required = false) String description,
            @RequestParam Long subjectId,
            @RequestParam String deadline,
            @RequestParam(defaultValue = "false")
                    boolean assignedToAll,
            @RequestParam(required = false)
                    List<Integer> studentIds,
            @RequestParam(required = false)
                    MultipartFile referenceFile,
            Authentication authentication) {

        try {

            LocalDateTime deadlineDate =
                    LocalDateTime.parse(deadline);

            Assignment assignment =
                    assignmentService.createAssignment(
                            title,
                            description,
                            subjectId,
                            deadlineDate,
                            assignedToAll,
                            studentIds,
                            authentication.getName(),
                            referenceFile
                    );

            return ResponseEntity.ok(
                    assignmentToMap(assignment));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ADMIN: Get all assignments
    @GetMapping
    public List<Map<String, Object>> getAllAssignments() {

        return assignmentService.getAllAssignments()
                .stream()
                .map(this::assignmentToMap)
                .toList();
    }

    // ADMIN: View submissions for an assignment
    @GetMapping("/{assignmentId}/submissions")
    public ResponseEntity<?> getSubmissions(
            @PathVariable Long assignmentId) {

        try {

            List<Map<String, Object>> submissions =
                    submissionService
                    .getSubmissionsByAssignment(assignmentId)
                    .stream()
                    .map(this::submissionToMap)
                    .toList();

            return ResponseEntity.ok(submissions);

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }

    // ADMIN: Review and grade submission
    @PutMapping("/submissions/{submissionId}/review")
    public ResponseEntity<?> reviewSubmission(
            @PathVariable Long submissionId,
            @RequestBody Map<String, Object> request) {

        try {

            Double marks = null;

            if (request.get("marks") != null) {
                marks = Double.valueOf(
                        request.get("marks").toString());
            }

            String feedback = request.get("feedback") == null
                    ? null
                    : request.get("feedback").toString();

            AssignmentSubmission submission =
                    submissionService.reviewSubmission(
                            submissionId,
                            marks,
                            feedback
                    );

            return ResponseEntity.ok(
                    submissionToMap(submission));

        } catch (IllegalArgumentException e) {

            return ResponseEntity.badRequest()
                    .body(Map.of("message", e.getMessage()));
        }
    }
}
