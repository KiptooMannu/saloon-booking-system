package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.NotificationLogDto;
import com.salonflow.service.NotificationService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public List<NotificationLogDto> getNotifications() {
        return notificationService.getNotifications();
    }

    @PostMapping("/mark-read")
    public void markVisibleRead() {
        notificationService.markVisibleRead();
    }

    @PostMapping("/reminders/{appointmentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public NotificationLogDto sendReminder(@PathVariable String appointmentId) {
        return notificationService.sendAppointmentReminder(appointmentId);
    }
}
