package com.berserkgym.routine;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RoutineRepository extends JpaRepository<Routine, Long> {

    List<Routine> findByOwnerIdAndKindOrderByUpdatedAtDesc(Long ownerId, RoutineKind kind);

    List<Routine> findByKindAndDraftFalseOrderByCreatedAtDesc(RoutineKind kind);

    List<Routine> findByKindAndFeaturedTrueAndDraftFalseOrderByCreatedAtDesc(RoutineKind kind);

    @Query("""
            select r from Routine r where r.kind = com.berserkgym.routine.RoutineKind.PERSONAL
              and r.visibility = com.berserkgym.routine.Visibility.PUBLIC
              and r.sourceRoutine is null
            order by r.saveCount desc, r.createdAt desc
            """)
    List<Routine> findCommunityTemplates();

    @Query("""
            select distinct r from Routine r
            left join fetch r.exercises re
            left join fetch re.exercise
            where r.id in :ids
            """)
    List<Routine> findAllWithExercisesByIdIn(@Param("ids") Collection<Long> ids);

    List<Routine> findByAssignedToIdAndKindAndDraftFalseOrderByCreatedAtDesc(Long userId, RoutineKind kind);

    List<Routine> findByKindOrderByUpdatedAtDesc(RoutineKind kind);

    List<Routine> findByPlanId(Long planId);

    @Query("""
            select distinct r from Routine r
            left join r.exercises ownExercise
            left join r.sourceRoutine source
            left join source.exercises sourceExercise
            where (ownExercise.exercise.id in :exerciseIds or sourceExercise.exercise.id in :exerciseIds)
              and r.draft = false
            """)
    List<Routine> findContainingExercises(@Param("exerciseIds") Collection<Long> exerciseIds);

    boolean existsBySourceRoutineIdAndOwnerId(Long sourceId, Long ownerId);
}
