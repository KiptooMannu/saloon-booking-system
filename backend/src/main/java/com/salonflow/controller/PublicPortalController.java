package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.*;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicPortalController {

    private final SettingsService settingsService;
    private final ServiceCatalogService catalogService;
    private final EmployeeService employeeService;
    private final ReviewService reviewService;
    private final CustomerService customerService;

    public PublicPortalController(
        SettingsService settingsService,
        ServiceCatalogService catalogService,
        EmployeeService employeeService,
        ReviewService reviewService,
        CustomerService customerService
    ) {
        this.settingsService = settingsService;
        this.catalogService = catalogService;
        this.employeeService = employeeService;
        this.reviewService = reviewService;
        this.customerService = customerService;
    }

    @GetMapping("/portal")
    public PublicPortalDto getPortal() {
        BusinessSettingsDto settings = settingsService.getSettings();
        List<CategoryDto> categories = catalogService.getCategories();
        List<ServiceDto> services = catalogService.getAllServices(true);
        List<EmployeeDto> employees = employeeService.getEmployees(true);
        List<ReviewDto> reviews = reviewService.getAllReviews();

        Set<String> reviewerIds = reviews.stream()
            .map(ReviewDto::customerId)
            .collect(Collectors.toSet());

        // Expose only minimal non-PII display names for public review attribution
        List<CustomerDto> reviewCustomers = customerService.getAllCustomers().stream()
            .filter(c -> reviewerIds.contains(c.id()))
            .map(c -> new CustomerDto(
                c.id(),
                null,
                c.fullName(),
                "",
                null,
                c.avatarUrl(),
                c.registrationDate(),
                null,
                "",
                "",
                false
            ))
            .toList();

        return new PublicPortalDto(settings, categories, services, employees, reviews, reviewCustomers);
    }
}
