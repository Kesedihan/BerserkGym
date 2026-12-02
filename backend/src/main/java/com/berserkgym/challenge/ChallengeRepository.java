package com.berserkgym.challenge;

import jakarta.persistence.LockModeType;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChallengeRepository extends JpaRepository<Challenge, Long> {

    @Query("select c from Challenge c join fetch c.creator left join fetch c.exercise where c.endDate >= :today order by c.endDate asc")
    List<Challenge> findNotFinished(@Param("today") LocalDate today);

    @Query("select c from Challenge c join fetch c.creator left join fetch c.exercise where c.endDate < :today order by c.endDate desc")
    List<Challenge> findFinished(@Param("today") LocalDate today);

    @Query("select c from Challenge c where c.endDate < :today and c.placementRewardsGranted = false")
    List<Challenge> findFinishedWithoutPlacementRewards(@Param("today") LocalDate today);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from Challenge c where c.id = :id")
    Optional<Challenge> findByIdForPlacementReward(@Param("id") Long id);
}
