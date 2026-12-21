package com.salonflow.service;

import com.salonflow.dto.ApiDtos.AvailabilityResponse;
import com.salonflow.dto.ApiDtos.TimeSlotOptionDto;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.repository.BusinessSettingsRepository;
import com.salonflow.repository.EmployeeRepository;
import com.salonflow.repository.ServiceRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AvailabilityDomainService {

    private static final List<AppointmentStatus> BLOCKING_STATUSES = List.of(
        AppointmentStatus.PENDING,
        AppointmentStatus.CONFIRMED,
        AppointmentStatus.IN_PROGRESS
    );

    private final ServiceRepository serviceRepository;
    private final EmployeeRepository employeeRepository;
    private final AppointmentRepository appointmentRepository;
    private final BusinessSettingsRepository settingsRepository;
    private final Clock clock;

    @Autowired
    public AvailabilityDomainService(
        ServiceRepository serviceRepository,
        EmployeeRepository employeeRepository,
        AppointmentRepository appointmentRepository,
        BusinessSettingsRepository settingsRepository
    ) {
        this(serviceRepository, employeeRepository, appointmentRepository, settingsRepository, Clock.systemDefaultZone());
    }

    public AvailabilityDomainService(
        ServiceRepository serviceRepository,
        EmployeeRepository employeeRepository,
        AppointmentRepository appointmentRepository,
        BusinessSettingsRepository settingsRepository,
        Clock clock
    ) {
        this.serviceRepository = serviceRepository;
        this.employeeRepository = employeeRepository;
        this.appointmentRepository = appointmentRepository;
        this.settingsRepository = settingsRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public AvailabilityResponse getAvailableSlots(
        String serviceId,
        LocalDate date,
        String employeeId,
        String excludeAppointmentId
    ) {
        ServiceEntity service = serviceRepository.findById(serviceId)
            .orElseThrow(() -> ApiException.notFound("Service not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings not initialized."));
        List<EmployeeEntity> employees = employeeRepository.findByActiveTrueOrderByFullNameAsc();
        List<AppointmentEntity> appointmentsOnDate =
            appointmentRepository.findByAppointmentDateAndStatusIn(date, BLOCKING_STATUSES);

        return computeSlots(
            date,
            service,
            employees,
            appointmentsOnDate,
            settings,
            employeeId == null || employeeId.isBlank() ? "ANY" : employeeId,
            excludeAppointmentId,
            30
        );
    }

    public AvailabilityResponse computeSlots(
        LocalDate date,
        ServiceEntity service,
        List<EmployeeEntity> employees,
        List<AppointmentEntity> appointmentsOnDate,
        BusinessSettingsEntity settings,
        String requestedEmployeeId,
        String excludeAppointmentId,
        int intervalMinutes
    ) {
        if (!service.isActive()) {
            return new AvailabilityResponse(date.toString(), List.of(), "This service is currently inactive.");
        }

        LocalDate today = LocalDate.now(clock);
        long diffDays = ChronoUnit.DAYS.between(today, date);
        if (diffDays < 0) {
            return new AvailabilityResponse(date.toString(), List.of(), "Cannot book appointments in the past.");
        }
        if (diffDays > settings.getAdvanceBookingDaysLimit()) {
            return new AvailabilityResponse(
                date.toString(),
                List.of(),
                "Bookings are open up to " + settings.getAdvanceBookingDaysLimit() + " days in advance."
            );
        }

        int dayOfWeek = date.getDayOfWeek().getValue() % 7; // Sunday = 0 .. Saturday = 6
        if (!settings.getWorkingDays().contains(dayOfWeek)) {
            return new AvailabilityResponse(date.toString(), List.of(), "The salon is closed on this day.");
        }
        if (settings.getPublicHolidays().contains(date)) {
            return new AvailabilityResponse(date.toString(), List.of(), "The salon is closed for a public holiday.");
        }

        int businessOpen = toMinutes(settings.getOpeningTime());
        int businessClose = toMinutes(settings.getClosingTime());
        if (businessClose <= businessOpen) {
            return new AvailabilityResponse(date.toString(), List.of(), "Invalid business operating hours.");
        }

        List<EmployeeEntity> candidates = employees.stream()
            .filter(EmployeeEntity::isActive)
            .filter(emp -> emp.getServices().stream().anyMatch(s -> s.getId().equals(service.getId()))
                || service.getAssignedEmployees().stream().anyMatch(e -> e.getId().equals(emp.getId())))
            .filter(emp -> "ANY".equalsIgnoreCase(requestedEmployeeId) || emp.getId().equals(requestedEmployeeId))
            .toList();

        if (candidates.isEmpty()) {
            return new AvailabilityResponse(date.toString(), List.of(), "No active specialists are assigned to this service.");
        }

        boolean isToday = diffDays == 0;
        int nowMinutes = toMinutes(LocalTime.now(clock));
        int duration = service.getDurationMinutes();
        int buffer = Math.max(0, settings.getBufferMinutes());

        Map<Integer, List<String>> slotMap = new TreeMap<>();

        for (EmployeeEntity emp : candidates) {
            WorkingHourEntity wh = emp.getWorkingHours().stream()
                .filter(w -> w.getDayOfWeek() == dayOfWeek)
                .findFirst()
                .orElse(null);
            if (wh == null || !wh.isWorking()) {
                continue;
            }

            int empStart = toMinutes(wh.getStartTime());
            int empEnd = toMinutes(wh.getEndTime());
            int effectiveStart = Math.max(businessOpen, empStart);
            int effectiveEnd = Math.min(businessClose, empEnd);
            if (effectiveEnd - effectiveStart < duration) {
                continue;
            }

            List<TimeOffEntity> dayBlocks = emp.getTimeOff().stream()
                .filter(t -> !date.isBefore(t.getStartDate()) && !date.isAfter(t.getEndDate()))
                .toList();
            if (dayBlocks.stream().anyMatch(b -> b.getStartTime() == null || b.getEndTime() == null)) {
                continue;
            }

            boolean hasBreak = wh.getBreakStart() != null && wh.getBreakEnd() != null
                && wh.getBreakEnd().isAfter(wh.getBreakStart());
            int breakStart = hasBreak ? toMinutes(wh.getBreakStart()) : -1;
            int breakEnd = hasBreak ? toMinutes(wh.getBreakEnd()) : -1;

            List<AppointmentEntity> empApts = appointmentsOnDate.stream()
                .filter(a -> !a.getId().equals(excludeAppointmentId))
                .filter(a -> a.getEmployee().getId().equals(emp.getId()))
                .filter(a -> BLOCKING_STATUSES.contains(a.getStatus()))
                .toList();

            for (int cursor = effectiveStart; cursor + duration <= effectiveEnd; cursor += intervalMinutes) {
                if (isToday && cursor <= nowMinutes) {
                    continue;
                }
                int slotEnd = cursor + duration;

                if (hasBreak && overlaps(cursor, slotEnd, breakStart, breakEnd)) {
                    continue;
                }

                int slotStartCopy = cursor;
                boolean overlapsLeave = dayBlocks.stream().anyMatch(b ->
                    overlaps(slotStartCopy, slotEnd, toMinutes(b.getStartTime()), toMinutes(b.getEndTime()))
                );
                if (overlapsLeave) {
                    continue;
                }

                boolean overlapsApt = empApts.stream().anyMatch(a -> {
                    int aStart = toMinutes(a.getStartTime());
                    int aEnd = toMinutes(a.getEndTime());
                    return overlaps(slotStartCopy, slotEnd + buffer, aStart, aEnd + buffer);
                });
                if (overlapsApt) {
                    continue;
                }

                slotMap.computeIfAbsent(cursor, k -> new ArrayList<>()).add(emp.getId());
            }
        }

        List<TimeSlotOptionDto> slots = slotMap.entrySet().stream()
            .map(entry -> new TimeSlotOptionDto(
                DtoMapper.fmtTime(fromMinutes(entry.getKey())),
                DtoMapper.fmtTime(fromMinutes(entry.getKey() + duration)),
                entry.getValue()
            ))
            .toList();

        return new AvailabilityResponse(
            date.toString(),
            slots,
            slots.isEmpty() ? "No open slots remain for this date." : null
        );
    }

    public record ValidatedAssignment(EmployeeEntity employee, LocalTime endTime) {}

    @Transactional
    public ValidatedAssignment validateAndLockSlot(
        ServiceEntity service,
        LocalDate date,
        LocalTime startTime,
        String requestedEmployeeId,
        String preferredEmployeeId,
        String excludeAppointmentId
    ) {
        AvailabilityResponse availability = getAvailableSlots(
            service.getId(),
            date,
            requestedEmployeeId,
            excludeAppointmentId
        );

        String requestedStart = DtoMapper.fmtTime(startTime);
        TimeSlotOptionDto matchingSlot = availability.slots().stream()
            .filter(s -> s.startTime().equals(requestedStart))
            .findFirst()
            .orElseThrow(() -> ApiException.conflict(
                availability.unavailableReason() != null
                    ? availability.unavailableReason()
                    : "Selected time (" + requestedStart + ") is no longer available."
            ));

        String chosenEmpId;
        if (requestedEmployeeId != null && !"ANY".equalsIgnoreCase(requestedEmployeeId)) {
            if (!matchingSlot.availableEmployeeIds().contains(requestedEmployeeId)) {
                throw ApiException.conflict("Selected specialist is no longer available at that time.");
            }
            chosenEmpId = requestedEmployeeId;
        } else if (preferredEmployeeId != null && matchingSlot.availableEmployeeIds().contains(preferredEmployeeId)) {
            chosenEmpId = preferredEmployeeId;
        } else {
            chosenEmpId = matchingSlot.availableEmployeeIds().get(0);
        }

        // Acquire row lock on employee and re-verify against current persisted appointments
        EmployeeEntity lockedEmployee = employeeRepository.findByIdForUpdate(chosenEmpId)
            .orElseThrow(() -> ApiException.notFound("Specialist not found."));
        BusinessSettingsEntity settings = settingsRepository.findById("default")
            .orElseThrow(() -> ApiException.notFound("Business settings not initialized."));
        List<AppointmentEntity> currentEmpApts = appointmentRepository
            .findByEmployeeIdAndAppointmentDateAndStatusIn(chosenEmpId, date, BLOCKING_STATUSES);

        AvailabilityResponse lockedCheck = computeSlots(
            date,
            service,
            List.of(lockedEmployee),
            currentEmpApts,
            settings,
            chosenEmpId,
            excludeAppointmentId,
            30
        );

        boolean stillOpen = lockedCheck.slots().stream()
            .anyMatch(s -> s.startTime().equals(requestedStart));
        if (!stillOpen) {
            throw ApiException.conflict("That slot was just reserved. Please select another time.");
        }

        return new ValidatedAssignment(lockedEmployee, startTime.plusMinutes(service.getDurationMinutes()));
    }

    private static int toMinutes(LocalTime t) {
        return t.getHour() * 60 + t.getMinute();
    }

    private static LocalTime fromMinutes(int mins) {
        int clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
        return LocalTime.of(clamped / 60, clamped % 60);
    }

    private static boolean overlaps(int aStart, int aEnd, int bStart, int bEnd) {
        return aStart < bEnd && bStart < aEnd;
    }
}
