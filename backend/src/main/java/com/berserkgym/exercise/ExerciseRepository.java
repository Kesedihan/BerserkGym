package com.berserkgym.exercise;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExerciseRepository extends JpaRepository<Exercise, Long> {

    @Query("""
            select e.id as id, e.name as name, e.muscleGroup as muscleGroup, e.mechanic as mechanic,
                   e.equipmentType as equipmentType, eq.id as equipmentId, eq.code as equipmentCode,
                   eq.status as equipmentStatus,
                   case when eq.id is null or eq.status = com.berserkgym.equipment.EquipmentStatus.AVAILABLE
                        then true else false end as available,
                   alt.id as alternativeId, alt.name as alternativeName, e.liftKey as liftKey,
                   e.description as description, e.imageUrl as imageUrl, e.imageUrls as imageUrls,
                   e.sourceId as sourceId, e.bodyPart as bodyPart, e.target as target,
                   e.secondaryMuscles as secondaryMuscles,
                   case when e.videoPath is not null then true else false end as hasVideoPath,
                   e.videoUrl as videoUrl, e.rankable as rankable
            from Exercise e
            left join e.equipment eq
            left join e.alternative alt
            where e.active = true
            order by e.muscleGroup, e.name
            """)
    List<ExerciseSummaryProjection> findActiveSummaries();

    @Query("select distinct e.equipmentType from Exercise e where e.active = true order by e.equipmentType")
    List<String> findActiveEquipmentTypes();

    @Query("select e from Exercise e left join fetch e.equipment left join fetch e.alternative where e.active = true order by e.muscleGroup, e.name")
    List<Exercise> findAllActiveWithEquipment();

    List<Exercise> findAllByOrderByIdAsc();

    @Query("select e from Exercise e left join fetch e.equipment where e.equipment.id = :equipmentId")
    List<Exercise> findByEquipmentId(@Param("equipmentId") Long equipmentId);

    @Query("select e from Exercise e join fetch e.equipment eq left join fetch e.alternative where eq.status <> com.berserkgym.equipment.EquipmentStatus.AVAILABLE")
    List<Exercise> findUnavailable();
}
