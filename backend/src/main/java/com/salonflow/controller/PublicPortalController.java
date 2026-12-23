package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.AppointmentEntity;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.AppointmentRepository;
import com.salonflow.service.*;
import java.time.Duration;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public")
public class PublicPortalController {

    private final SettingsService settingsService;
    private final ServiceCatalogService catalogService;
    private final EmployeeService employeeService;
    private final ReviewService reviewService;
    private final CustomerService customerService;
    private final AppointmentRepository appointmentRepository;

    public PublicPortalController(
        SettingsService settingsService,
        ServiceCatalogService catalogService,
        EmployeeService employeeService,
        ReviewService reviewService,
        CustomerService customerService,
        AppointmentRepository appointmentRepository
    ) {
        this.settingsService = settingsService;
        this.catalogService = catalogService;
        this.employeeService = employeeService;
        this.reviewService = reviewService;
        this.customerService = customerService;
        this.appointmentRepository = appointmentRepository;
    }

    @GetMapping("/bookings/lookup")
    public BookingLookupDto lookupBooking(
        @RequestParam String reference,
        @RequestParam String contact
    ) {
        String ref = reference.trim();
        String needle = contact.trim().toLowerCase();
        if (ref.isEmpty() || needle.isEmpty()) {
            throw ApiException.badRequest("Booking reference and email or phone are required.");
        }
        AppointmentEntity apt = appointmentRepository.findByBookingReferenceIgnoreCase(ref)
            .orElseThrow(() -> ApiException.notFound("No booking found for reference: " + ref));

        String email = apt.getCustomer().getEmail() != null ? apt.getCustomer().getEmail().toLowerCase() : "";
        String phone = apt.getCustomer().getPhone() != null ? apt.getCustomer().getPhone().replaceAll("\\s+", "").toLowerCase() : "";
        String cleanNeedle = needle.replaceAll("\\s+", "");
        if (!email.equals(needle) && !phone.contains(cleanNeedle) && !cleanNeedle.contains(phone)) {
            throw ApiException.forbidden("Contact details do not match this booking reference.");
        }

        BusinessSettingsDto settings = settingsService.getSettings();
        return new BookingLookupDto(
            apt.getId(),
            apt.getBookingReference(),
            apt.getStatus().name(),
            apt.getService().getName(),
            apt.getEmployee().getFullName(),
            apt.getAppointmentDate().toString(),
            DtoMapper.fmtTime(apt.getStartTime()),
            DtoMapper.fmtTime(apt.getEndTime()),
            apt.getPriceSnapshotKes(),
            apt.getDiscountAmountKes(),
            apt.getPromoCode(),
            apt.getDepositAmountKes(),
            apt.isDepositPaid(),
            settings.currency()
        );
    }

    @GetMapping("/portal")
    public ResponseEntity<PublicPortalDto> getPortal() {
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

        PublicPortalDto payload = new PublicPortalDto(
            settings,
            categories,
            services,
            employees,
            reviews,
            reviewCustomers
        );

        return ResponseEntity.ok()
            .cacheControl(CacheControl.maxAge(Duration.ofSeconds(60)).cachePublic().staleWhileRevalidate(Duration.ofSeconds(300)))
            .body(payload);
    }
}
