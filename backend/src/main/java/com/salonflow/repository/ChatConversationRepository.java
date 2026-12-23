package com.salonflow.repository;

import com.salonflow.entity.ChatConversationEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatConversationRepository extends JpaRepository<ChatConversationEntity, String> {
    List<ChatConversationEntity> findAllByOrderByLastMessageAtDesc();
    List<ChatConversationEntity> findByVisitorTokenOrderByLastMessageAtDesc(String visitorToken);
    Optional<ChatConversationEntity> findByAppointmentId(String appointmentId);
    Optional<ChatConversationEntity> findByBookingReferenceIgnoreCase(String bookingReference);
}
