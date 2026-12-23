package com.salonflow.controller;

import com.salonflow.service.CloudinaryUploadService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/uploads")
public class CloudinaryUploadController {
    private final CloudinaryUploadService uploadService;

    public CloudinaryUploadController(CloudinaryUploadService uploadService) {
        this.uploadService = uploadService;
    }

    @PostMapping("/cloudinary/signature")
    @PreAuthorize("hasRole('ADMIN')")
    public CloudinaryUploadService.Signature createSignature(@RequestBody(required = false) SignatureRequest request) {
        String folder = request == null ? null : request.folder();
        return uploadService.createSignature(folder);
    }

    public record SignatureRequest(String folder) {}
}
