
package com.learnova.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.learnova.student.entity.Attendance;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {

    List<Attendance> findByStudentId(Integer studentId);

}
