
package com.learnova.student.service;

import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;

import com.learnova.student.entity.Student;
import com.learnova.student.repository.StudentRepository;

@Service
public class StudentService {

    private final StudentRepository repository;

    public StudentService(StudentRepository repository) {
        this.repository = repository;
    }

    // Get all students
    public List<Student> getAllStudents() {
        return repository.findAll();
    }

    // Get student by ID
    public Optional<Student> getStudentById(int id) {
        return repository.findById(id);
    }

    // Add student
    public Student addStudent(Student student) {
        return repository.save(student);
    }

    // Update student
    public Optional<Student> updateStudent(int id, Student newStudent) {

        Optional<Student> existingStudent = repository.findById(id);

        if (existingStudent.isPresent()) {

            Student student = existingStudent.get();

            student.setFullName(newStudent.getFullName());
            student.setEmail(newStudent.getEmail());
            student.setDepartment(newStudent.getDepartment());
            student.setYearOfStudy(newStudent.getYearOfStudy());

            return Optional.of(repository.save(student));
        }

        return Optional.empty();
    }

    // Delete student
    public boolean deleteStudent(int id) {

        if (repository.existsById(id)) {
            repository.deleteById(id);
            return true;
        }

        return false;
    }
}
