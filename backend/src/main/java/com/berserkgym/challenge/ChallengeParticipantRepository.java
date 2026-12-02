package com.berserkgym.challenge;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChallengeParticipantRepository extends JpaRepository<ChallengeParticipant, Long> {

    Optional<ChallengeParticipant> findByChallengeIdAndUserId(Long challengeId, Long userId);

    @Query("""
            select p from ChallengeParticipant p join fetch p.challenge c left join fetch c.exercise
            where p.user.id = :userId and p.completed = false and c.completedAt is null
              and c.startDate <= :day and c.endDate >= :day
            """)
    List<ChallengeParticipant> findOpenForUserOn(@Param("userId") Long userId, @Param("day") LocalDate day);

    List<ChallengeParticipant> findByChallengeId(Long challengeId);

    @Query("select coalesce(sum(p.progress), 0) from ChallengeParticipant p where p.challenge.id = :challengeId")
    double sumProgress(@Param("challengeId") Long challengeId);

    @Query("select p from ChallengeParticipant p join fetch p.user where p.challenge.id = :challengeId order by p.progress desc, p.joinedAt asc, p.id asc")
    List<ChallengeParticipant> ranking(@Param("challengeId") Long challengeId, Pageable pageable);

    @Query("""
            select count(p) from ChallengeParticipant p
            where p.challenge.id = :challengeId and (
              p.progress > :progress or
              (p.progress = :progress and (p.joinedAt < :joinedAt or (p.joinedAt = :joinedAt and p.id < :participantId)))
            )
            """)
    long countBefore(@Param("challengeId") Long challengeId, @Param("progress") double progress,
                     @Param("joinedAt") java.time.Instant joinedAt, @Param("participantId") Long participantId);

    long countByUserIdAndCompletedTrue(Long userId);

    /** Filas: [challengeId, participantes, suma de progreso]. */
    @Query("select p.challenge.id, count(p), sum(p.progress) from ChallengeParticipant p where p.challenge.id in :ids group by p.challenge.id")
    List<Object[]> statsFor(@Param("ids") Collection<Long> challengeIds);

    @Query("select p from ChallengeParticipant p where p.user.id = :userId and p.challenge.id in :ids")
    List<ChallengeParticipant> findMine(@Param("userId") Long userId, @Param("ids") Collection<Long> challengeIds);

    @Query("""
            select mine.challenge.id, count(ahead)
            from ChallengeParticipant mine left join ChallengeParticipant ahead
              on ahead.challenge.id = mine.challenge.id and (
                ahead.progress > mine.progress or
                (ahead.progress = mine.progress and
                  (ahead.joinedAt < mine.joinedAt or (ahead.joinedAt = mine.joinedAt and ahead.id < mine.id)))
              )
            where mine.user.id = :userId and mine.challenge.id in :ids
            group by mine.challenge.id
            """)
    List<Object[]> positionsForUser(@Param("userId") Long userId, @Param("ids") Collection<Long> challengeIds);
}
