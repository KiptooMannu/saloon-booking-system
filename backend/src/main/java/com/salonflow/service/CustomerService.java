package com.salonflow.service;

import com.salonflow.dto.ApiDtos.CustomerDto;
import com.salonflow.dto.ApiDtos.CreateWalkInCustomerRequest;
import com.salonflow.dto.ApiDtos.UpdateCustomerNotesRequest;
import com.salonflow.entity.CustomerEntity;
import com.salonflow.entity.UserRole;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.CustomerRepository;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final SecurityContextHelper securityContextHelper;

    public CustomerService(
        CustomerRepository customerRepository,
        SecurityContextHelper securityContextHelper
    ) {
        this.customerRepository = customerRepository;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<CustomerDto> getAllCustomers() {
        return customerRepository.findAllByOrderByRegistrationDateDesc().stream()
            .map(DtoMapper::toCustomerDto)
            .toList();
    }

    @Transactional
    public CustomerDto createWalkInCustomer(CreateWalkInCustomerRequest request) {
        CustomerEntity customer = new CustomerEntity();
        customer.setId(UUID.randomUUID().toString());
        customer.setFullName(request.fullName().trim());
        customer.setPhone(request.phone().trim());
        customer.setEmail(
            request.email() != null && !request.email().isBlank()
                ? request.email().trim()
                : null
        );
        customer.setAvatarUrl(request.avatarUrl());
        customer.setInternalNotes(
            request.internalNotes() != null ? request.internalNotes().trim() : "Registered via walk-in desk."
        );
        customer.setWalkInOnly(true);
        customerRepository.save(customer);
        return DtoMapper.toCustomerDto(customer);
    }

    @Transactional(readOnly = true)
    public CustomerDto getCustomerById(String customerId) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        CustomerEntity customer = customerRepository.findById(customerId)
            .orElseThrow(() -> ApiException.notFound("Customer not found."));
        if (actor.role() == UserRole.CUSTOMER
            && (customer.getUser() == null || !customer.getUser().getId().equals(actor.userId()))) {
            throw ApiException.forbidden("You may only view your own customer profile.");
        }
        return DtoMapper.toCustomerDto(customer);
    }

    @Transactional(readOnly = true)
    public CustomerDto getMyCustomerProfile() {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        CustomerEntity customer = customerRepository.findByUserId(actor.userId())
            .orElseThrow(() -> ApiException.notFound("Customer profile not found."));
        return DtoMapper.toCustomerDto(customer);
    }

    @Transactional
    public CustomerDto updateNotes(String customerId, UpdateCustomerNotesRequest req) {
        CustomerEntity customer = customerRepository.findById(customerId)
            .orElseThrow(() -> ApiException.notFound("Customer not found."));

        customer.setPreferredEmployeeId(
            req.preferredEmployeeId() != null && !req.preferredEmployeeId().isBlank()
                ? req.preferredEmployeeId().trim()
                : null
        );
        if (req.preferences() != null) {
            customer.setPreferences(req.preferences().trim());
        }
        if (req.internalNotes() != null) {
            customer.setInternalNotes(req.internalNotes().trim());
        }
        customerRepository.save(customer);
        return DtoMapper.toCustomerDto(customer);
    }
}
