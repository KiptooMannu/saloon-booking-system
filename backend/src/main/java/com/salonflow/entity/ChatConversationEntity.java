package com.salonflow.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "chat_conversations")
public class ChatConversationEntity {

    @Id
    @Column(length = 80)
    private String id;

    @Column(nullable = false, length = 20)
    private String type = "ENQUIRY"; // ENQUIRY | BOOKING

    @Column(name = "appointment_id", length = 64)
    private String appointmentId;

    @Column(name = "booking_reference", length = 60)
    private String bookingReference;

    @Column(name = "visitor_name", nullable = false, length = 160)
    private String visitorName;

    @Column(name = "visitor_email", length = 190)
    private String visitorEmail;

    @Column(name = "visitor_phone", length = 40)
    private String visitorPhone;

    @Column(name = "visitor_token", nullable = false, length = 120)
    private String visitorToken;

    @Column(nullable = false, length = 20)
    private String status = "OPEN"; // OPEN | RESOLVED

    @Column(name = "unread_admin_count", nullable = false)
    private int unreadAdminCount = 0;

    @Column(name = "last_message_preview", nullable = false, columnDefinition = "TEXT")
    private String lastMessagePreview = "";

    @Column(name = "last_message_at", nullable = false)
    private Instant lastMessageAt = Instant.now();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getAppointmentId() { return appointmentId; }
    public void setAppointmentId(String appointmentId) { this.appointmentId = appointmentId; }
    public String getBookingReference() { return bookingReference; }
    public void setBookingReference(String bookingReference) { this.bookingReference = bookingReference; }
    public String getVisitorName() { return visitorName; }
    public void setVisitorName(String visitorName) { this.visitorName = visitorName; }
    public String getVisitorEmail() { return visitorEmail; }
    public void setVisitorEmail(String visitorEmail) { this.visitorEmail = visitorEmail; }
    public String getVisitorPhone() { return visitorPhone; }
    public void setVisitorPhone(String visitorPhone) { this.visitorPhone = visitorPhone; }
    public String getVisitorToken() { return visitorToken; }
    public void setVisitorToken(String visitorToken) { this.visitorToken = visitorToken; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public int getUnreadAdminCount() { return unreadAdminCount; }
    public void setUnreadAdminCount(int unreadAdminCount) { this.unreadAdminCount = unreadAdminCount; }
    public String getLastMessagePreview() { return lastMessagePreview; }
    public void setLastMessagePreview(String lastMessagePreview) { this.lastMessagePreview = lastMessagePreview; }
    public Instant getLastMessageAt() { return lastMessageAt; }
    public void setLastMessageAt(Instant lastMessageAt) { this.lastMessageAt = lastMessageAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
