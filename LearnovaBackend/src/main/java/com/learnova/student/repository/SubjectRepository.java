
package com.learnova.student.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.learnova.student.entity.Subject;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
	
}
