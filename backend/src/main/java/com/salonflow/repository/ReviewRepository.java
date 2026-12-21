package com.salonflow.repository;

import com.salonflow.entity.ReviewEntity;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReviewRepository extends JpaRepository<ReviewEntity, String> {
    boolean existsByAppointmentId(String appointmentId);

    @EntityGraph(attributePaths = {"appointment", "customer", "employee", "service"})
    List<ReviewEntity> findAllByOrderByCreatedAtDesc();

    @EntityGraph(attributePaths = {"appointment", "customer", "employee", "service"})
    List<ReviewEntity> findByCustomerIdOrderByCreatedAtDesc(String customerId);
}
