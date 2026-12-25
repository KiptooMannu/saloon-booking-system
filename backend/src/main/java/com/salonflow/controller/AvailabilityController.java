package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.AvailabilityResponse;
import com.salonflow.exception.ApiException;
import com.salonflow.service.AvailabilityDomainService;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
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
        @RequestParam(required = false, defaultValue = "") String date,
        @RequestParam(required = false, defaultValue = "ANY") String employeeId,
        @RequestParam(required = false) String excludeAppointmentId
    ) {
        String trimmedDate = date == null ? "" : date.trim();
        if (trimmedDate.isEmpty()) {
            throw ApiException.badRequest("Please select a valid appointment date (YYYY-MM-DD).");
        }
        LocalDate parsedDate;
        try {
            parsedDate = LocalDate.parse(trimmedDate);
        } catch (DateTimeParseException ex) {
            throw ApiException.badRequest("Invalid date format. Expected YYYY-MM-DD.");
        }
        return availabilityService.getAvailableSlots(
            serviceId,
            parsedDate,
            employeeId,
            excludeAppointmentId
        );
    }
}
