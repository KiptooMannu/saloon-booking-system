package com.salonflow.repository;

import com.salonflow.entity.ChatMessageEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ChatMessageRepository extends JpaRepository<ChatMessageEntity, String> {
    List<ChatMessageEntity> findByConversationIdOrderByCreatedAtAsc(String conversationId);
}
