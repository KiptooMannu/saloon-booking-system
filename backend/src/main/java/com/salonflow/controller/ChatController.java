package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.ChatService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping("/presence")
    public ChatPresenceDto getPresence() {
        return chatService.getPresence();
    }

    @GetMapping("/conversations")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ChatConversationDto> getAllConversations() {
        return chatService.getAllConversationsForAdmin();
    }

    @GetMapping("/portal-conversations")
    public List<ChatConversationDto> getPortalConversations() {
        return chatService.getPortalConversations();
    }

    @PostMapping("/employee-chat")
    @PreAuthorize("hasRole('ADMIN')")
    public ChatConversationDto openEmployeeChat(@Valid @RequestBody OpenEmployeeChatRequest req) {
        return chatService.openEmployeeChat(req);
    }

    @GetMapping("/my-conversations")
    public List<ChatConversationDto> getMyConversations(@RequestParam String visitorToken) {
        return chatService.getVisitorConversations(visitorToken);
    }

    @PostMapping("/enquiries")
    public ChatConversationDto startEnquiry(@Valid @RequestBody CreateEnquiryChatRequest req) {
        return chatService.startEnquiry(req);
    }

    @PostMapping("/booking-chat")
    public ChatConversationDto openBookingChat(@Valid @RequestBody OpenBookingChatRequest req) {
        return chatService.openBookingChat(req);
    }

    @GetMapping("/conversations/{conversationId}/messages")
    public List<ChatMessageDto> getMessages(
        @PathVariable String conversationId,
        @RequestParam(required = false) String visitorToken
    ) {
        return chatService.getMessages(conversationId, visitorToken);
    }

    @PostMapping("/conversations/{conversationId}/messages")
    public ChatMessageDto sendMessage(
        @PathVariable String conversationId,
        @Valid @RequestBody SendChatMessageRequest req
    ) {
        return chatService.sendMessage(conversationId, req);
    }

    @PostMapping("/conversations/{conversationId}/mark-read")
    @PreAuthorize("hasRole('ADMIN')")
    public ChatConversationDto markRead(@PathVariable String conversationId) {
        return chatService.markReadByAdmin(conversationId);
    }

    @PostMapping("/conversations/{conversationId}/mark-deposit-paid")
    @PreAuthorize("hasRole('ADMIN')")
    public ChatConversationDto markDepositPaid(@PathVariable String conversationId) {
        return chatService.markDepositPaidAndConfirm(conversationId);
    }
}
