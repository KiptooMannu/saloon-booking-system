package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.AppointmentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/appointments")
public class AppointmentController {

    private final AppointmentService appointmentService;

    public AppointmentController(AppointmentService appointmentService) {
        this.appointmentService = appointmentService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<AppointmentDto> getAllAppointments() {
        return appointmentService.getAllAppointments();
    }

    @GetMapping("/my")
    public List<AppointmentDto> getMyAppointments() {
        return appointmentService.getMyAppointments();
    }

    @PostMapping
    public AppointmentDto createAppointment(@Valid @RequestBody CreateAppointmentRequest request) {
        return appointmentService.createAppointment(request);
    }

    @PatchMapping("/{id}/status")
    public AppointmentDto updateStatus(
        @PathVariable String id,
        @Valid @RequestBody StatusUpdateRequest request
    ) {
        return appointmentService.updateStatus(id, request);
    }

    @PatchMapping("/{id}/reschedule")
    public AppointmentDto reschedule(
        @PathVariable String id,
        @Valid @RequestBody RescheduleRequest request
    ) {
        return appointmentService.reschedule(id, request);
    }
}
