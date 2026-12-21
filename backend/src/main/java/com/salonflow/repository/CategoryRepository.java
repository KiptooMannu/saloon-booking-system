package com.salonflow.repository;

import com.salonflow.entity.CategoryEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<CategoryEntity, String> {
    List<CategoryEntity> findAllByOrderBySortOrderAsc();
    boolean existsByNameIgnoreCase(String name);
}
