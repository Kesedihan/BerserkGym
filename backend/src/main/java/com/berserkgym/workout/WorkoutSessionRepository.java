package com.berserkgym.workout;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutSessionRepository extends JpaRepository<WorkoutSession, Long> {

    @Query("""
            select count(s) from WorkoutSession s
            where s.user.id = :userId and s.routine.plan.id = :planId and s.finishedAt >= :from and s.finishedAt < :to
            """)
    long countPlanSessions(@Param("userId") Long userId, @Param("planId") Long planId,
                           @Param("from") Instant from, @Param("to") Instant to);

    List<WorkoutSession> findByUserIdOrderByFinishedAtDesc(Long userId, Pageable pageable);

    long countByUserId(Long userId);

    Optional<WorkoutSession> findByUserIdAndClientMutationId(Long userId, UUID clientMutationId);

    long countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(Long userId, Instant from, Instant to);

    @Query("select s from WorkoutSession s join fetch s.user left join fetch s.prExercise left join fetch s.routine where s.user.id in :userIds order by s.finishedAt desc")
    List<WorkoutSession> findFeed(@Param("userIds") Collection<Long> userIds, Pageable pageable);

    @Query("select coalesce(sum(s.totalVolumeKg), 0) from WorkoutSession s where s.user.id = :userId")
    double totalVolume(@Param("userId") Long userId);

    /** Ranking de volumen. Filas: [userId, volumen]. */
    @Query("select s.user.id, sum(s.totalVolumeKg) from WorkoutSession s where s.finishedAt >= :from and s.finishedAt < :to group by s.user.id")
    List<Object[]> volumeByUserBetween(@Param("from") Instant from, @Param("to") Instant to);
}
