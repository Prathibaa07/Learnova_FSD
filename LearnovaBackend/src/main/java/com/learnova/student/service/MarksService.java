
package com.learnova.student.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.learnova.student.entity.Marks;
import com.learnova.student.repository.MarksRepository;

@Service
public class MarksService {

    private final MarksRepository marksRepository;

    public MarksService(MarksRepository marksRepository) {
        this.marksRepository = marksRepository;
    }

    // Get all marks
    public List<Marks> getAllMarks() {
        return marksRepository.findAll();
    }

    // Get marks by ID
    public Marks getMarksById(Long id) {
        return marksRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Marks record not found"));
    }

    // Get marks by student ID
    public List<Marks> getMarksByStudent(Integer studentId) {
        return marksRepository.findByStudentId(studentId);
    }

    // Add marks
    public Marks addMarks(Marks marks) {
        return marksRepository.save(marks);
    }

    // Update marks
    public Marks updateMarks(Long id, Marks newMarks) {

        Marks marks = getMarksById(id);

        marks.setStudent(newMarks.getStudent());
        marks.setSubject(newMarks.getSubject());
        marks.setExamName(newMarks.getExamName());
        marks.setExamDate(newMarks.getExamDate());
        marks.setTotalMarks(newMarks.getTotalMarks());
        marks.setObtainedMarks(newMarks.getObtainedMarks());

        return marksRepository.save(marks);
    }

    // Delete marks
    public void deleteMarks(Long id) {
        marksRepository.deleteById(id);
    }
}
