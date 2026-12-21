package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;
    private final ServiceRepository serviceRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final SecurityContextHelper securityContextHelper;

    public EmployeeService(
        EmployeeRepository employeeRepository,
        UserRepository userRepository,
        ServiceRepository serviceRepository,
        AuditLogRepository auditLogRepository,
        PasswordEncoder passwordEncoder,
        SecurityContextHelper securityContextHelper
    ) {
        this.employeeRepository = employeeRepository;
        this.userRepository = userRepository;
        this.serviceRepository = serviceRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<EmployeeDto> getEmployees(boolean activeOnly) {
        List<EmployeeEntity> list = activeOnly
            ? employeeRepository.findByActiveTrueOrderByFullNameAsc()
            : employeeRepository.findAll();
        return list.stream()
            .sorted(Comparator.comparing(EmployeeEntity::getFullName))
            .map(DtoMapper::toEmployeeDto)
            .toList();
    }

    @Transactional
    public EmployeeDto saveEmployee(String employeeId, SaveEmployeeRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        String email = req.email().trim().toLowerCase();
        boolean isUpdate = employeeId != null && !employeeId.isBlank();

        EmployeeEntity emp;
        UserEntity user;

        if (isUpdate) {
            emp = employeeRepository.findById(employeeId)
                .orElseThrow(() -> ApiException.notFound("Employee not found."));
            user = emp.getUser();
            if (!user.getEmail().equalsIgnoreCase(email) && userRepository.existsByEmailIgnoreCase(email)) {
                throw ApiException.conflict("Another user already uses that email.");
            }
            user.setFullName(req.fullName().trim());
            user.setEmail(email);
            user.setPhone(req.phone().trim());
            user.setActive(req.active());
            userRepository.save(user);
        } else {
            if (userRepository.existsByEmailIgnoreCase(email)) {
                throw ApiException.conflict("An account with this email already exists.");
            }
            if (req.initialPassword() == null || req.initialPassword().trim().length() < 8) {
                throw ApiException.badRequest("Initial portal password (minimum 8 characters) is required for a new employee.");
            }

            user = new UserEntity();
            user.setId("usr-" + UUID.randomUUID());
            user.setFullName(req.fullName().trim());
            user.setEmail(email);
            user.setPhone(req.phone().trim());
            user.setPasswordHash(passwordEncoder.encode(req.initialPassword()));
            user.setRole(UserRole.EMPLOYEE);
            user.setAvatarUrl(
                req.avatarUrl() != null && !req.avatarUrl().isBlank()
                    ? req.avatarUrl().trim()
                    : "/images/user/user-02.jpg"
            );
            user.setActive(req.active());
            user.setCreatedAt(Instant.now());
            userRepository.save(user);

            emp = new EmployeeEntity();
            emp.setId("emp-" + UUID.randomUUID());
            emp.setUser(user);

            for (int day = 0; day <= 6; day++) {
                WorkingHourEntity wh = new WorkingHourEntity();
                wh.setId("wh-" + UUID.randomUUID());
                wh.setEmployee(emp);
                wh.setDayOfWeek(day);
                wh.setWorking(day != 0);
                wh.setStartTime(day == 6 ? LocalTime.of(9, 0) : LocalTime.of(8, 30));
                wh.setEndTime(day == 6 ? LocalTime.of(17, 0) : LocalTime.of(18, 30));
                wh.setBreakStart(LocalTime.of(13, 0));
                wh.setBreakEnd(LocalTime.of(14, 0));
                emp.getWorkingHours().add(wh);
            }
        }

        emp.setFullName(req.fullName().trim());
        emp.setEmail(email);
        emp.setPhone(req.phone().trim());
        emp.setSpecialization(req.specialization().trim());
        emp.setBio(req.bio() != null ? req.bio().trim() : "");
        if (req.avatarUrl() != null && !req.avatarUrl().isBlank()) {
            emp.setAvatarUrl(req.avatarUrl().trim());
        } else if (emp.getAvatarUrl() == null) {
            emp.setAvatarUrl("/images/user/user-02.jpg");
        }
        emp.setActive(req.active());

        Set<ServiceEntity> selectedServices = new HashSet<>();
        if (req.serviceIds() != null && !req.serviceIds().isEmpty()) {
            selectedServices.addAll(serviceRepository.findAllById(req.serviceIds()));
        }
        emp.setServices(selectedServices);
        employeeRepository.save(emp);

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction(isUpdate ? "UPDATE_EMPLOYEE" : "CREATE_EMPLOYEE");
        audit.setEntityType("EMPLOYEE");
        audit.setEntityId(emp.getId());
        audit.setSummary((isUpdate ? "Updated" : "Registered") + " employee " + emp.getFullName());
        audit.setCreatedAt(Instant.now());
        auditLogRepository.save(audit);

        return DtoMapper.toEmployeeDto(emp);
    }

    @Transactional
    public EmployeeDto updateWorkingHours(String employeeId, List<WorkingHourSlotDto> slots) {
        EmployeeEntity emp = verifyScheduleAccess(employeeId);

        Map<Integer, WorkingHourEntity> existingByDay = new HashMap<>();
        for (WorkingHourEntity wh : emp.getWorkingHours()) {
            existingByDay.put(wh.getDayOfWeek(), wh);
        }

        for (WorkingHourSlotDto dto : slots) {
            LocalTime start = DtoMapper.parseTime(dto.startTime());
            LocalTime end = DtoMapper.parseTime(dto.endTime());
            if (dto.isWorking() && (start == null || end == null || !end.isAfter(start))) {
                throw ApiException.badRequest("Invalid shift times for day " + dto.dayOfWeek());
            }

            WorkingHourEntity wh = existingByDay.computeIfAbsent(dto.dayOfWeek(), d -> {
                WorkingHourEntity created = new WorkingHourEntity();
                created.setId("wh-" + UUID.randomUUID());
                created.setEmployee(emp);
                created.setDayOfWeek(d);
                emp.getWorkingHours().add(created);
                return created;
            });

            wh.setWorking(dto.isWorking());
            wh.setStartTime(start != null ? start : LocalTime.of(9, 0));
            wh.setEndTime(end != null ? end : LocalTime.of(17, 0));
            wh.setBreakStart(DtoMapper.parseTime(dto.breakStart()));
            wh.setBreakEnd(DtoMapper.parseTime(dto.breakEnd()));
        }

        employeeRepository.save(emp);
        return DtoMapper.toEmployeeDto(emp);
    }

    @Transactional
    public TimeOffPeriodDto addTimeOff(String employeeId, CreateTimeOffRequest req) {
        EmployeeEntity emp = verifyScheduleAccess(employeeId);

        LocalDate start = LocalDate.parse(req.startDate());
        LocalDate end = LocalDate.parse(req.endDate());
        if (end.isBefore(start)) {
            throw ApiException.badRequest("Leave end date cannot precede start date.");
        }

        TimeOffEntity entity = new TimeOffEntity();
        entity.setId("to-" + UUID.randomUUID());
        entity.setEmployee(emp);
        entity.setStartDate(start);
        entity.setEndDate(end);
        entity.setStartTime(DtoMapper.parseTime(req.startTime()));
        entity.setEndTime(DtoMapper.parseTime(req.endTime()));
        entity.setReason(req.reason().trim());
        entity.setType(req.type());
        emp.getTimeOff().add(entity);
        employeeRepository.save(emp);

        return DtoMapper.toTimeOffDto(entity);
    }

    @Transactional
    public void removeTimeOff(String employeeId, String timeOffId) {
        EmployeeEntity emp = verifyScheduleAccess(employeeId);
        emp.getTimeOff().removeIf(t -> t.getId().equals(timeOffId));
        employeeRepository.save(emp);
    }

    private EmployeeEntity verifyScheduleAccess(String employeeId) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        EmployeeEntity emp = employeeRepository.findById(employeeId)
            .orElseThrow(() -> ApiException.notFound("Employee not found."));

        if (actor.role() == UserRole.EMPLOYEE && !emp.getUser().getId().equals(actor.userId())) {
            throw ApiException.forbidden("Employees can only manage their own availability.");
        }
        if (actor.role() != UserRole.ADMIN && actor.role() != UserRole.EMPLOYEE) {
            throw ApiException.forbidden("Unauthorized schedule update.");
        }
        return emp;
    }
}
