package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.CustomerDto;
import com.salonflow.dto.ApiDtos.CreateWalkInCustomerRequest;
import com.salonflow.dto.ApiDtos.UpdateCustomerNotesRequest;
import com.salonflow.service.CustomerService;
import java.util.List;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public List<CustomerDto> getAllCustomers() {
        return customerService.getAllCustomers();
    }

    @PostMapping("/walk-in")
    @PreAuthorize("hasRole('ADMIN')")
    public CustomerDto createWalkInCustomer(@RequestBody @Valid CreateWalkInCustomerRequest request) {
        return customerService.createWalkInCustomer(request);
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('CUSTOMER')")
    public CustomerDto getMyCustomerProfile() {
        return customerService.getMyCustomerProfile();
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'CUSTOMER')")
    public CustomerDto getCustomerById(@PathVariable String id) {
        return customerService.getCustomerById(id);
    }

    @PatchMapping("/{id}/notes")
    @PreAuthorize("hasRole('ADMIN')")
    public CustomerDto updateNotes(
        @PathVariable String id,
        @RequestBody UpdateCustomerNotesRequest request
    ) {
        return customerService.updateNotes(id, request);
    }
}
