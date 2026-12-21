package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.CreateReviewRequest;
import com.salonflow.dto.ApiDtos.ReviewDto;
import com.salonflow.dto.ApiDtos.ReviewResponseRequest;
import com.salonflow.service.ReviewService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reviews")
public class ReviewController {

    private final ReviewService reviewService;

    public ReviewController(ReviewService reviewService) {
        this.reviewService = reviewService;
    }

    @GetMapping
    public List<ReviewDto> getAllReviews() {
        return reviewService.getAllReviews();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('CUSTOMER', 'ADMIN')")
    public ReviewDto createReview(@Valid @RequestBody CreateReviewRequest request) {
        return reviewService.createReview(request);
    }

    @PatchMapping("/{id}/response")
    @PreAuthorize("hasRole('ADMIN')")
    public ReviewDto respondToReview(
        @PathVariable String id,
        @Valid @RequestBody ReviewResponseRequest request
    ) {
        return reviewService.respondToReview(id, request);
    }
}
