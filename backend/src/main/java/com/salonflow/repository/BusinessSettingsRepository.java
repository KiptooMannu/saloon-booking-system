package com.salonflow.repository;

import com.salonflow.entity.BusinessSettingsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BusinessSettingsRepository extends JpaRepository<BusinessSettingsEntity, String> {
}
