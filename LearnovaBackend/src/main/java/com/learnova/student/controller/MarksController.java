
package com.learnova.student.controller;

import java.util.List;

import org.springframework.web.bind.annotation.*;

import com.learnova.student.entity.Marks;
import com.learnova.student.service.MarksService;

@RestController
@RequestMapping("/api/marks")
@CrossOrigin(origins = "http://localhost:3000")
public class MarksController {

    private final MarksService marksService;

    public MarksController(MarksService marksService) {
        this.marksService = marksService;
    }

    // Get all marks
    @GetMapping
    public List<Marks> getAllMarks() {
        return marksService.getAllMarks();
    }

    // Get marks by ID
    @GetMapping("/{id}")
    public Marks getMarksById(@PathVariable Long id) {
        return marksService.getMarksById(id);
    }

    // Get marks by student ID
    @GetMapping("/student/{studentId}")
    public List<Marks> getMarksByStudent(
            @PathVariable Integer studentId) {
        return marksService.getMarksByStudent(studentId);
    }

    // Add marks
    @PostMapping
    public Marks addMarks(@RequestBody Marks marks) {
        return marksService.addMarks(marks);
    }

    // Update marks
    @PutMapping("/{id}")
    public Marks updateMarks(
            @PathVariable Long id,
            @RequestBody Marks marks) {
        return marksService.updateMarks(id, marks);
    }

    // Delete marks
    @DeleteMapping("/{id}")
    public void deleteMarks(@PathVariable Long id) {
        marksService.deleteMarks(id);
    }
}
