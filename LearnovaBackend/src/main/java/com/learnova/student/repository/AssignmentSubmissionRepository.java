
package com.learnova.student.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.learnova.student.entity.AssignmentSubmission;

@Repository
public interface AssignmentSubmissionRepository
        extends JpaRepository<AssignmentSubmission, Long> {

    List<AssignmentSubmission> findByAssignmentId(Long assignmentId);

    List<AssignmentSubmission> findByStudentId(Integer studentId);

    Optional<AssignmentSubmission> findByAssignmentIdAndStudentId(
            Long assignmentId, Integer studentId);

    long countByAssignmentId(Long assignmentId);
}
