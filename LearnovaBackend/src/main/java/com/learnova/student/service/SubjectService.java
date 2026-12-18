
package com.learnova.student.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.learnova.student.entity.Subject;
import com.learnova.student.repository.SubjectRepository;

@Service
public class SubjectService {

    private final SubjectRepository subjectRepository;

    public SubjectService(SubjectRepository subjectRepository) {
        this.subjectRepository = subjectRepository;
    }

    // Get all subjects
    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    // Get subject by ID
    public Subject getSubjectById(Long id) {
        return subjectRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Subject not found"));
    }

    // Add subject
    public Subject addSubject(Subject subject) {
        return subjectRepository.save(subject);
    }

    // Update subject
    public Subject updateSubject(Long id, Subject newSubject) {

        Subject subject = getSubjectById(id);

        subject.setSubjectCode(newSubject.getSubjectCode());
        subject.setSubjectName(newSubject.getSubjectName());
        subject.setDepartment(newSubject.getDepartment());
        subject.setSemester(newSubject.getSemester());

        return subjectRepository.save(subject);
    }

    // Delete subject
    public void deleteSubject(Long id) {
        subjectRepository.deleteById(id);
    }
}
