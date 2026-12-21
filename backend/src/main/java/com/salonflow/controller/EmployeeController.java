package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.EmployeeService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {

    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
    }

    @GetMapping
    public List<EmployeeDto> getEmployees(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return employeeService.getEmployees(activeOnly);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public EmployeeDto createEmployee(@Valid @RequestBody SaveEmployeeRequest request) {
        return employeeService.saveEmployee(null, request);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public EmployeeDto updateEmployee(@PathVariable String id, @Valid @RequestBody SaveEmployeeRequest request) {
        return employeeService.saveEmployee(id, request);
    }

    @PutMapping("/{id}/working-hours")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public EmployeeDto updateWorkingHours(
        @PathVariable String id,
        @RequestBody List<WorkingHourSlotDto> slots
    ) {
        return employeeService.updateWorkingHours(id, slots);
    }

    @PostMapping("/{id}/time-off")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public TimeOffPeriodDto addTimeOff(
        @PathVariable String id,
        @Valid @RequestBody CreateTimeOffRequest request
    ) {
        return employeeService.addTimeOff(id, request);
    }

    @DeleteMapping("/{id}/time-off/{timeOffId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public void removeTimeOff(@PathVariable String id, @PathVariable String timeOffId) {
        employeeService.removeTimeOff(id, timeOffId);
    }
}
