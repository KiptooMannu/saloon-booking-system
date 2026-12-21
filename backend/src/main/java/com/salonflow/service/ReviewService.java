package com.salonflow.service;

import com.salonflow.dto.ApiDtos.CreateReviewRequest;
import com.salonflow.dto.ApiDtos.ReviewDto;
import com.salonflow.dto.ApiDtos.ReviewResponseRequest;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final AppointmentRepository appointmentRepository;
    private final CustomerRepository customerRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityContextHelper securityContextHelper;

    public ReviewService(
        ReviewRepository reviewRepository,
        AppointmentRepository appointmentRepository,
        CustomerRepository customerRepository,
        AuditLogRepository auditLogRepository,
        SecurityContextHelper securityContextHelper
    ) {
        this.reviewRepository = reviewRepository;
        this.appointmentRepository = appointmentRepository;
        this.customerRepository = customerRepository;
        this.auditLogRepository = auditLogRepository;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<ReviewDto> getAllReviews() {
        return reviewRepository.findAllByOrderByCreatedAtDesc().stream()
            .map(DtoMapper::toReviewDto)
            .toList();
    }

    @Transactional
    public ReviewDto createReview(CreateReviewRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        AppointmentEntity apt = appointmentRepository.findById(req.appointmentId())
            .orElseThrow(() -> ApiException.notFound("Appointment not found."));

        if (apt.getStatus() != AppointmentStatus.COMPLETED) {
            throw ApiException.badRequest("Reviews are allowed only after an appointment is completed.");
        }
        if (reviewRepository.existsByAppointmentId(apt.getId())) {
            throw ApiException.conflict("A review has already been submitted for this appointment.");
        }
        if (actor.role() == UserRole.CUSTOMER) {
            CustomerEntity cust = customerRepository.findByUserId(actor.userId())
                .orElseThrow(() -> ApiException.forbidden("Customer profile missing."));
            if (!cust.getId().equals(apt.getCustomer().getId())) {
                throw ApiException.forbidden("You may only review your own completed appointments.");
            }
        }

        ReviewEntity review = new ReviewEntity();
        review.setId("rev-" + UUID.randomUUID());
        review.setAppointment(apt);
        review.setCustomer(apt.getCustomer());
        review.setEmployee(apt.getEmployee());
        review.setService(apt.getService());
        review.setRating(req.rating());
        review.setComment(req.comment().trim());
        review.setCreatedAt(Instant.now());
        reviewRepository.save(review);

        return DtoMapper.toReviewDto(review);
    }

    @Transactional
    public ReviewDto respondToReview(String reviewId, ReviewResponseRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        ReviewEntity review = reviewRepository.findById(reviewId)
            .orElseThrow(() -> ApiException.notFound("Review not found."));

        Instant now = Instant.now();
        review.setAdminResponse(req.adminResponse().trim());
        review.setRespondedAt(now);
        reviewRepository.save(review);

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction("RESPOND_REVIEW");
        audit.setEntityType("REVIEW");
        audit.setEntityId(reviewId);
        audit.setSummary("Posted management reply to review " + reviewId);
        audit.setCreatedAt(now);
        auditLogRepository.save(audit);

        return DtoMapper.toReviewDto(review);
    }
}
