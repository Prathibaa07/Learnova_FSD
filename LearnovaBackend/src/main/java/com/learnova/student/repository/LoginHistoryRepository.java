
package com.learnova.student.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.learnova.student.entity.LoginHistory;

public interface LoginHistoryRepository
        extends JpaRepository<LoginHistory, Long> {

    List<LoginHistory> findByUserIdOrderByLoginTimeDesc(Long userId);

    List<LoginHistory> findAllByOrderByLoginTimeDesc();

    List<LoginHistory> findByActiveTrueOrderByLoginTimeDesc();

    Optional<LoginHistory> findFirstByUserUsernameAndActiveTrueOrderByLoginTimeDesc(
            String username);
}
