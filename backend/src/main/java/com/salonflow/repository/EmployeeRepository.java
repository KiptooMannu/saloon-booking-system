package com.salonflow.repository;

import com.salonflow.entity.EmployeeEntity;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmployeeRepository extends JpaRepository<EmployeeEntity, String> {
    Optional<EmployeeEntity> findByUserId(String userId);

    @EntityGraph(attributePaths = {"services", "workingHours", "timeOff"})
    List<EmployeeEntity> findByActiveTrueOrderByFullNameAsc();

    @Override
    @EntityGraph(attributePaths = {"services", "workingHours", "timeOff"})
    List<EmployeeEntity> findAll();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM EmployeeEntity e WHERE e.id = :id")
    Optional<EmployeeEntity> findByIdForUpdate(@Param("id") String id);
}
