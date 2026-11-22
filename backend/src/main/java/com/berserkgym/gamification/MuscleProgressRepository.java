package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MuscleProgressRepository extends JpaRepository<MuscleProgress, Long> {

    List<MuscleProgress> findByUserId(Long userId);

    Optional<MuscleProgress> findByUserIdAndMuscleGroup(Long userId, MuscleGroup muscleGroup);
}
