package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.PaymentRecordDto;
import com.salonflow.dto.ApiDtos.RecordPaymentRequest;
import com.salonflow.service.PaymentService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public List<PaymentRecordDto> getAllPayments() {
        return paymentService.getAllPayments();
    }

    @GetMapping("/appointment/{appointmentId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'CUSTOMER')")
    public List<PaymentRecordDto> getPaymentsForAppointment(@PathVariable String appointmentId) {
        return paymentService.getPaymentsForAppointment(appointmentId);
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public PaymentRecordDto recordPayment(@Valid @RequestBody RecordPaymentRequest request) {
        return paymentService.recordPayment(request);
    }
}
