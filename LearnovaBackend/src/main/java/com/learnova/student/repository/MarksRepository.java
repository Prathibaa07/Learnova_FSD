
package com.learnova.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.learnova.student.entity.Marks;

public interface MarksRepository extends JpaRepository<Marks, Long> {

    List<Marks> findByStudentId(Integer studentId);

}
