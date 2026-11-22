package com.berserkgym.challenge;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ChallengeRepository extends JpaRepository<Challenge, Long> {

    @Query("select c from Challenge c join fetch c.creator left join fetch c.exercise where c.endDate >= :today order by c.endDate asc")
    List<Challenge> findNotFinished(@Param("today") LocalDate today);

    @Query("select c from Challenge c join fetch c.creator left join fetch c.exercise where c.endDate < :today order by c.endDate desc")
    List<Challenge> findFinished(@Param("today") LocalDate today);
}
