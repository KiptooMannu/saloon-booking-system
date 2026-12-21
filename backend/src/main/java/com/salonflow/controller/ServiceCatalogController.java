package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.service.ServiceCatalogService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ServiceCatalogController {

    private final ServiceCatalogService catalogService;

    public ServiceCatalogController(ServiceCatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/categories")
    public List<CategoryDto> getCategories() {
        return catalogService.getCategories();
    }

    @PostMapping("/categories")
    @PreAuthorize("hasRole('ADMIN')")
    public CategoryDto createCategory(@Valid @RequestBody CreateCategoryRequest request) {
        return catalogService.createCategory(request);
    }

    @GetMapping("/services")
    public List<ServiceDto> getServices(@RequestParam(defaultValue = "false") boolean activeOnly) {
        return catalogService.getAllServices(activeOnly);
    }

    @PostMapping("/services")
    @PreAuthorize("hasRole('ADMIN')")
    public ServiceDto createService(@Valid @RequestBody SaveServiceRequest request) {
        return catalogService.saveService(null, request);
    }

    @PutMapping("/services/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ServiceDto updateService(@PathVariable String id, @Valid @RequestBody SaveServiceRequest request) {
        return catalogService.saveService(id, request);
    }

    @PatchMapping("/services/{id}/toggle-active")
    @PreAuthorize("hasRole('ADMIN')")
    public ServiceDto toggleServiceActive(@PathVariable String id) {
        return catalogService.toggleServiceActive(id);
    }
}
