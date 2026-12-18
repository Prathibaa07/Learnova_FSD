
package com.learnova.student.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.learnova.student.entity.Attendance;
import com.learnova.student.repository.AttendanceRepository;

@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    // Get all attendance records
    public List<Attendance> getAllAttendance() {
        return attendanceRepository.findAll();
    }

    // Get attendance by ID
    public Attendance getAttendanceById(Long id) {
        return attendanceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Attendance record not found"));
    }

    // Get attendance by student ID
    public List<Attendance> getAttendanceByStudent(Integer studentId) {
        return attendanceRepository.findByStudentId(studentId);
    }

    // Add attendance
    public Attendance addAttendance(Attendance attendance) {
        return attendanceRepository.save(attendance);
    }

    // Update attendance
    public Attendance updateAttendance(Long id, Attendance newAttendance) {

        Attendance attendance = getAttendanceById(id);

        attendance.setStudent(newAttendance.getStudent());
        attendance.setSubject(newAttendance.getSubject());
        attendance.setAttendanceDate(newAttendance.getAttendanceDate());
        attendance.setStatus(newAttendance.getStatus());

        return attendanceRepository.save(attendance);
    }

    // Delete attendance
    public void deleteAttendance(Long id) {
        attendanceRepository.deleteById(id);
    }
}
