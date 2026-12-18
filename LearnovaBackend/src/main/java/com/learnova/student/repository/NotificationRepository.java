package com.learnova.student.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.learnova.student.entity.Notification;

public interface NotificationRepository extends JpaRepository<Notification, Long> {

    List<Notification> findByTargetUserId(Long userId);

    // Get notifications using the logged-in student's username
    List<Notification> findByTargetUserUsernameOrderByCreatedAtDesc(String username);
}