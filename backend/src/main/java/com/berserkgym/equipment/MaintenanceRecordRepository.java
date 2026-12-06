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

    @Query(value = """
            select coalesce(sum(coalesce(actual_cost, estimated_cost)), 0) as cost,
                   coalesce(sum(case when paid then coalesce(actual_cost, estimated_cost) else 0 end), 0) as paid
            from maintenance_records
            where started_at >= :from and started_at < :to
            """, nativeQuery = true)
    MaintenanceCostTotalsProjection costTotalsStartedBetween(@Param("from") Instant from, @Param("to") Instant to);
}
