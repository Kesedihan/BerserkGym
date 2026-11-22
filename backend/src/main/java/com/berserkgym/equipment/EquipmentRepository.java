package com.berserkgym.equipment;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EquipmentRepository extends JpaRepository<Equipment, Long> {

    List<Equipment> findAllByOrderByCodeAsc();

    long countByStatus(EquipmentStatus status);

    boolean existsByCodeIgnoreCase(String code);
}
