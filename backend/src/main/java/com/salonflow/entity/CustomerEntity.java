package com.salonflow.entity;

import jakarta.persistence.*;
import java.time.LocalDate;

@Entity
@Table(name = "customers")
public class CustomerEntity {

    @Id
    @Column(length = 64)
    private String id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", unique = true)
    private UserEntity user;

    @Column(name = "full_name", nullable = false, length = 160)
    private String fullName;

    @Column(nullable = false, length = 40)
    private String phone;

    @Column(length = 190)
    private String email;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "registration_date", nullable = false)
    private LocalDate registrationDate = LocalDate.now();

    @Column(name = "preferred_employee_id", length = 64)
    private String preferredEmployeeId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String preferences = "";

    @Column(name = "internal_notes", nullable = false, columnDefinition = "TEXT")
    private String internalNotes = "";

    @Column(name = "is_walk_in_only", nullable = false)
    private boolean walkInOnly = false;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }
    public UserEntity getUser() { return user; }
    public void setUser(UserEntity user) { this.user = user; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public LocalDate getRegistrationDate() { return registrationDate; }
    public void setRegistrationDate(LocalDate registrationDate) { this.registrationDate = registrationDate; }
    public String getPreferredEmployeeId() { return preferredEmployeeId; }
    public void setPreferredEmployeeId(String preferredEmployeeId) { this.preferredEmployeeId = preferredEmployeeId; }
    public String getPreferences() { return preferences; }
    public void setPreferences(String preferences) { this.preferences = preferences; }
    public String getInternalNotes() { return internalNotes; }
    public void setInternalNotes(String internalNotes) { this.internalNotes = internalNotes; }
    public boolean isWalkInOnly() { return walkInOnly; }
    public void setWalkInOnly(boolean walkInOnly) { this.walkInOnly = walkInOnly; }
}
