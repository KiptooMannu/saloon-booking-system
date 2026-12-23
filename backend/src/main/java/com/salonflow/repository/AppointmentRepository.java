package com.salonflow.repository;

import com.salonflow.entity.AppointmentEntity;
import com.salonflow.entity.AppointmentStatus;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppointmentRepository extends JpaRepository<AppointmentEntity, String> {
    @Override
    @EntityGraph(attributePaths = {"customer", "employee", "service"})
    List<AppointmentEntity> findAll();

    @EntityGraph(attributePaths = {"customer", "employee", "service"})
    List<AppointmentEntity> findByCustomerIdOrderByAppointmentDateDescStartTimeDesc(String customerId);

    @EntityGraph(attributePaths = {"customer", "employee", "service"})
    List<AppointmentEntity> findByEmployeeIdOrderByAppointmentDateDescStartTimeDesc(String employeeId);

    List<AppointmentEntity> findByEmployeeIdAndAppointmentDateAndStatusIn(
        String employeeId,
        LocalDate appointmentDate,
        Collection<AppointmentStatus> statuses
    );

    List<AppointmentEntity> findByAppointmentDateAndStatusIn(
        LocalDate appointmentDate,
        Collection<AppointmentStatus> statuses
    );

    @EntityGraph(attributePaths = {"customer", "employee", "service"})
    Optional<AppointmentEntity> findByBookingReferenceIgnoreCase(String bookingReference);
}
