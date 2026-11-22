package com.berserkgym.gamification;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StreakRepository extends JpaRepository<Streak, Long> {

    List<Streak> findByCurrentStreakGreaterThan(int min);
}
