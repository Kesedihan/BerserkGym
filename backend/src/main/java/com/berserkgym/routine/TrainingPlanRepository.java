package com.berserkgym.routine;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TrainingPlanRepository extends JpaRepository<TrainingPlan, Long> {

    Optional<TrainingPlan> findFirstByAthleteIdAndActiveTrueOrderByStartDateDesc(Long athleteId);

    List<TrainingPlan> findByAthleteIdOrderByStartDateDesc(Long athleteId);
}
