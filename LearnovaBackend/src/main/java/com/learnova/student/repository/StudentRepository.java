package com.learnova.student.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.learnova.student.entity.Student;

public interface StudentRepository extends JpaRepository<Student, Integer> {

    Optional<Student> findByEmail(String email);

    Optional<Student> findByUserUsername(String username);
}