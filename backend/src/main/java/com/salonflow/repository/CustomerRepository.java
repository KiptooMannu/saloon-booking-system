package com.salonflow.repository;

import com.salonflow.entity.CustomerEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CustomerRepository extends JpaRepository<CustomerEntity, String> {
    Optional<CustomerEntity> findByUserId(String userId);
    Optional<CustomerEntity> findByEmailIgnoreCase(String email);
    List<CustomerEntity> findAllByOrderByRegistrationDateDesc();
}
