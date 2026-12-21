package com.salonflow.repository;

import com.salonflow.entity.NotificationEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationEntity, String> {
    List<NotificationEntity> findAllByOrderBySentAtDesc();
    List<NotificationEntity> findByRecipientUserIdOrRecipientEmailIgnoreCaseOrderBySentAtDesc(
        String recipientUserId,
        String recipientEmail
    );
}
