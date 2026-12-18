
package com.learnova.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.learnova.student.entity.AssignmentTarget;

@Repository
public interface AssignmentTargetRepository
        extends JpaRepository<AssignmentTarget, Long> {

    List<AssignmentTarget> findByStudentId(Integer studentId);

    List<AssignmentTarget> findByAssignmentId(Long assignmentId);

    void deleteByAssignmentId(Long assignmentId);
}
