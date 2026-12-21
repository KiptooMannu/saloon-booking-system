package com.salonflow.repository;

import com.salonflow.entity.ServiceEntity;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceRepository extends JpaRepository<ServiceEntity, String> {
    @Override
    @EntityGraph(attributePaths = {"category", "assignedEmployees"})
    List<ServiceEntity> findAll();

    @EntityGraph(attributePaths = {"category", "assignedEmployees"})
    List<ServiceEntity> findByActiveTrueOrderByNameAsc();
}
