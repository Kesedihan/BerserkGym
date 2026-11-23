package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MuscleProgressRepository extends JpaRepository<MuscleProgress, Long> {

    List<MuscleProgress> findByUserId(Long userId);

    Optional<MuscleProgress> findByUserIdAndMuscleGroup(Long userId, MuscleGroup muscleGroup);

    @org.springframework.data.jpa.repository.Query("""
            select mp from MuscleProgress mp join fetch mp.user
            where mp.user.id in :userIds
            """)
    List<MuscleProgress> findByUserIdsWithUsers(@org.springframework.data.repository.query.Param("userIds") List<Long> userIds);
}
