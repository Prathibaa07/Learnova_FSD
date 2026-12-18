
package com.learnova.student.dto;

public class StudentDashboardResponse {

    private Integer id;
    private String fullName;
    private String email;
    private String department;
    private Integer yearOfStudy;

    public StudentDashboardResponse() {
    }

    public StudentDashboardResponse(
            Integer id,
            String fullName,
            String email,
            String department,
            Integer yearOfStudy) {

        this.id = id;
        this.fullName = fullName;
        this.email = email;
        this.department = department;
        this.yearOfStudy = yearOfStudy;
    }

    public Integer getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public String getDepartment() {
        return department;
    }

    public Integer getYearOfStudy() {
        return yearOfStudy;
    }
}
