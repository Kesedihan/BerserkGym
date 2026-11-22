package com.berserkgym.exercise;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    @Query("select e from Exercise e left join fetch e.equipment left join fetch e.alternative where e.active = true order by e.muscleGroup, e.name")
    List<Exercise> findAllActiveWithEquipment();

    List<Exercise> findAllByOrderByIdAsc();

    long countBySourceIdIsNotNull();

    @Query("select e from Exercise e left join fetch e.equipment where e.equipment.id = :equipmentId")
    List<Exercise> findByEquipmentId(@Param("equipmentId") Long equipmentId);

    @Query("select e from Exercise e join fetch e.equipment eq left join fetch e.alternative where eq.status <> com.berserkgym.equipment.EquipmentStatus.AVAILABLE")
    List<Exercise> findUnavailable();
}
