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
              and r.visibility = com.berserkgym.routine.Visibility.PUBLIC and r.owner.id <> :userId
              and r.sourceRoutine is null
            order by r.saveCount desc, r.createdAt desc
            """)
    List<Routine> findCommunityTemplates(@Param("userId") Long userId);

    List<Routine> findByAssignedToIdAndKindAndDraftFalseOrderByCreatedAtDesc(Long userId, RoutineKind kind);

    List<Routine> findByKindOrderByUpdatedAtDesc(RoutineKind kind);

    List<Routine> findByPlanId(Long planId);

    @Query("select distinct r from Routine r join r.exercises re where re.exercise.id in :exerciseIds and r.draft = false")
    List<Routine> findContainingExercises(@Param("exerciseIds") Collection<Long> exerciseIds);

    boolean existsBySourceRoutineIdAndOwnerId(Long sourceId, Long ownerId);
}
