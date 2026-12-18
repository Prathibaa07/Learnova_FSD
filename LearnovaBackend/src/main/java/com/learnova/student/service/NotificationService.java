
package com.learnova.student.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.learnova.student.entity.Notification;
import com.learnova.student.repository.NotificationRepository;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    // Get all notifications
    public List<Notification> getAllNotifications() {
        return notificationRepository.findAll();
    }

    // Get notification by ID
    public Notification getNotificationById(Long id) {
        return notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
    }

    // Get notifications for a particular user
    public List<Notification> getUserNotifications(Long userId) {
        return notificationRepository.findByTargetUserId(userId);
    }

    // Create notification
    public Notification addNotification(Notification notification) {
        return notificationRepository.save(notification);
    }

    // Update notification
    public Notification updateNotification(Long id, Notification newNotification) {

        Notification notification = getNotificationById(id);

        notification.setTitle(newNotification.getTitle());
        notification.setMessage(newNotification.getMessage());
        notification.setIsRead(newNotification.getIsRead());

        return notificationRepository.save(notification);
    }

    // Delete notification
    public void deleteNotification(Long id) {
        notificationRepository.deleteById(id);
    }
}
