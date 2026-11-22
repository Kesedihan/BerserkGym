package com.berserkgym.equipment;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MaintenanceRecordRepository extends JpaRepository<MaintenanceRecord, Long> {

    Optional<MaintenanceRecord> findFirstByEquipmentIdAndClosedAtIsNullOrderByStartedAtDesc(Long equipmentId);

    List<MaintenanceRecord> findByEquipmentIdOrderByStartedAtDesc(Long equipmentId);

    @Query("select m from MaintenanceRecord m where m.closedAt is null")
    List<MaintenanceRecord> findOpen();

    @Query("select m from MaintenanceRecord m where m.startedAt >= :from and m.startedAt < :to")
    List<MaintenanceRecord> findStartedBetween(@Param("from") Instant from, @Param("to") Instant to);
}
