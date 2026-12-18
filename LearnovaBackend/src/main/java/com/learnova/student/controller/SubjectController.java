
package com.learnova.student.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.learnova.student.entity.Subject;
import com.learnova.student.service.SubjectService;

@RestController
@RequestMapping("/api/subjects")
@CrossOrigin(originPatterns = {
	    "http://localhost:*",
	    "http://127.0.0.1:*"
	})

public class SubjectController {

    private final SubjectService subjectService;

    public SubjectController(SubjectService subjectService) {
        this.subjectService = subjectService;
    }

    // Get all subjects
    @GetMapping
    public List<Subject> getAllSubjects() {
        return subjectService.getAllSubjects();
    }

    // Get subject by ID
    @GetMapping("/{id}")
    public Subject getSubjectById(@PathVariable Long id) {
        return subjectService.getSubjectById(id);
    }

    // Add subject
    @PostMapping
    public Subject addSubject(@RequestBody Subject subject) {
        return subjectService.addSubject(subject);
    }

    // Update subject
    @PutMapping("/{id}")
    public Subject updateSubject(
            @PathVariable Long id,
            @RequestBody Subject subject) {
        return subjectService.updateSubject(id, subject);
    }

    // Delete subject
    @DeleteMapping("/{id}")
    public void deleteSubject(@PathVariable Long id) {
        subjectService.deleteSubject(id);
    }
}
