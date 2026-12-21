package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import com.salonflow.exception.ApiException;
import com.salonflow.repository.*;
import com.salonflow.security.CurrentUserPrincipal;
import com.salonflow.security.SecurityContextHelper;
import java.time.Instant;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ServiceCatalogService {

    private final CategoryRepository categoryRepository;
    private final ServiceRepository serviceRepository;
    private final EmployeeRepository employeeRepository;
    private final AuditLogRepository auditLogRepository;
    private final SecurityContextHelper securityContextHelper;

    public ServiceCatalogService(
        CategoryRepository categoryRepository,
        ServiceRepository serviceRepository,
        EmployeeRepository employeeRepository,
        AuditLogRepository auditLogRepository,
        SecurityContextHelper securityContextHelper
    ) {
        this.categoryRepository = categoryRepository;
        this.serviceRepository = serviceRepository;
        this.employeeRepository = employeeRepository;
        this.auditLogRepository = auditLogRepository;
        this.securityContextHelper = securityContextHelper;
    }

    @Transactional(readOnly = true)
    public List<CategoryDto> getCategories() {
        return categoryRepository.findAllByOrderBySortOrderAsc().stream()
            .map(DtoMapper::toCategoryDto)
            .toList();
    }

    @Transactional
    public CategoryDto createCategory(CreateCategoryRequest req) {
        if (categoryRepository.existsByNameIgnoreCase(req.name().trim())) {
            throw ApiException.conflict("Category already exists.");
        }
        CategoryEntity cat = new CategoryEntity();
        cat.setId("cat-" + UUID.randomUUID());
        cat.setName(req.name().trim());
        cat.setDescription(req.description() != null ? req.description().trim() : "");
        cat.setSortOrder((int) categoryRepository.count() + 1);
        categoryRepository.save(cat);
        return DtoMapper.toCategoryDto(cat);
    }

    @Transactional(readOnly = true)
    public List<ServiceDto> getAllServices(boolean activeOnly) {
        List<ServiceEntity> list = activeOnly
            ? serviceRepository.findByActiveTrueOrderByNameAsc()
            : serviceRepository.findAll();
        return list.stream()
            .sorted(Comparator.comparing(ServiceEntity::getName))
            .map(DtoMapper::toServiceDto)
            .toList();
    }

    @Transactional
    public ServiceDto saveService(String serviceId, SaveServiceRequest req) {
        CurrentUserPrincipal actor = securityContextHelper.requireCurrentUser();
        CategoryEntity category = categoryRepository.findById(req.categoryId())
            .orElseThrow(() -> ApiException.notFound("Category not found."));

        boolean isUpdate = serviceId != null && !serviceId.isBlank();
        ServiceEntity entity = isUpdate
            ? serviceRepository.findById(serviceId)
                .orElseThrow(() -> ApiException.notFound("Service not found."))
            : new ServiceEntity();

        if (!isUpdate) {
            entity.setId("srv-" + UUID.randomUUID());
        }
        entity.setName(req.name().trim());
        entity.setDescription(req.description() != null ? req.description().trim() : "");
        entity.setCategory(category);
        entity.setPriceKes(req.priceKes());
        entity.setDurationMinutes(req.durationMinutes());
        entity.setImageUrl(
            req.imageUrl() != null && !req.imageUrl().isBlank()
                ? req.imageUrl().trim()
                : "/images/cards/card-01.jpg"
        );
        entity.setActive(req.active());

        serviceRepository.save(entity);

        Set<String> targetEmpIds = req.assignedEmployeeIds() != null
            ? new HashSet<>(req.assignedEmployeeIds())
            : Set.of();

        List<EmployeeEntity> allEmployees = employeeRepository.findAll();
        Set<EmployeeEntity> assigned = new HashSet<>();
        for (EmployeeEntity emp : allEmployees) {
            boolean shouldAssign = targetEmpIds.contains(emp.getId());
            boolean currentlyAssigned = emp.getServices().stream()
                .anyMatch(s -> s.getId().equals(entity.getId()));
            if (shouldAssign && !currentlyAssigned) {
                emp.getServices().add(entity);
                employeeRepository.save(emp);
            } else if (!shouldAssign && currentlyAssigned) {
                emp.getServices().removeIf(s -> s.getId().equals(entity.getId()));
                employeeRepository.save(emp);
            }
            if (shouldAssign) {
                assigned.add(emp);
            }
        }
        entity.setAssignedEmployees(assigned);

        AuditLogEntity audit = new AuditLogEntity();
        audit.setId("aud-" + UUID.randomUUID());
        audit.setActorUserId(actor.userId());
        audit.setActorName(actor.fullName());
        audit.setActorRole(actor.role());
        audit.setAction(isUpdate ? "UPDATE_SERVICE" : "CREATE_SERVICE");
        audit.setEntityType("SERVICE");
        audit.setEntityId(entity.getId());
        audit.setSummary((isUpdate ? "Updated" : "Created") + " service " + entity.getName());
        audit.setCreatedAt(Instant.now());
        auditLogRepository.save(audit);

        return DtoMapper.toServiceDto(entity);
    }

    @Transactional
    public ServiceDto toggleServiceActive(String serviceId) {
        ServiceEntity existing = serviceRepository.findById(serviceId)
            .orElseThrow(() -> ApiException.notFound("Service not found."));
        SaveServiceRequest patch = new SaveServiceRequest(
            existing.getName(),
            existing.getDescription(),
            existing.getCategory().getId(),
            existing.getPriceKes(),
            existing.getDurationMinutes(),
            existing.getImageUrl(),
            !existing.isActive(),
            existing.getAssignedEmployees().stream().map(EmployeeEntity::getId).toList()
        );
        return saveService(serviceId, patch);
    }
}
