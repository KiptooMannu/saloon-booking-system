package com.salonflow.repository;

import com.salonflow.entity.PromoCodeEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PromoCodeRepository extends JpaRepository<PromoCodeEntity, String> {
    Optional<PromoCodeEntity> findByCodeIgnoreCase(String code);
    List<PromoCodeEntity> findAllByOrderByCreatedAtDesc();
}
