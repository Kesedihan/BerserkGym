package com.berserkgym.user;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BodyWeightLogRepository extends JpaRepository<BodyWeightLog, Long> {

    Optional<BodyWeightLog> findByUserIdAndLoggedOn(Long userId, LocalDate loggedOn);

    List<BodyWeightLog> findByUserIdAndLoggedOnGreaterThanEqualOrderByLoggedOnAsc(Long userId, LocalDate from);

    Optional<BodyWeightLog> findFirstByUserIdOrderByLoggedOnAsc(Long userId);
}
