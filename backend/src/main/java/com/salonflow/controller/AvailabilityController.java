package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.AvailabilityResponse;
import com.salonflow.service.AvailabilityDomainService;
import java.time.LocalDate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/availability")
public class AvailabilityController {

    private final AvailabilityDomainService availabilityService;

    public AvailabilityController(AvailabilityDomainService availabilityService) {
        this.availabilityService = availabilityService;
    }

    @GetMapping
    public AvailabilityResponse getAvailableSlots(
        @RequestParam String serviceId,
        @RequestParam String date,
        @RequestParam(required = false, defaultValue = "ANY") String employeeId,
        @RequestParam(required = false) String excludeAppointmentId
    ) {
        return availabilityService.getAvailableSlots(
            serviceId,
            LocalDate.parse(date),
            employeeId,
            excludeAppointmentId
        );
    }
}
