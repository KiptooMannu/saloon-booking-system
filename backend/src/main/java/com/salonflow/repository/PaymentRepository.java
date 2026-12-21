package com.salonflow.repository;

import com.salonflow.entity.PaymentEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PaymentRepository extends JpaRepository<PaymentEntity, String> {
    List<PaymentEntity> findByAppointmentId(String appointmentId);
    List<PaymentEntity> findAllByOrderByPaidAtDesc();
}
