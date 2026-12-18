
package com.learnova.student.entity;

import jakarta.persistence.*;

@Entity
@Table(
    name = "assignment_targets",
    uniqueConstraints = {
        @UniqueConstraint(
            columnNames = {"assignment_id", "student_id"}
        )
    }
)
public class AssignmentTarget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assignment_id", nullable = false)
    private Assignment assignment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    public AssignmentTarget() {
    }

    public AssignmentTarget(Assignment assignment, Student student) {
        this.assignment = assignment;
        this.student = student;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Assignment getAssignment() {
        return assignment;
    }

    public void setAssignment(Assignment assignment) {
        this.assignment = assignment;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }
}
