package com.berserkgym.workout;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.MuscleGroup;
import java.time.Instant;
import java.util.List;
import java.util.Collection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {

    interface FeedExerciseSummary {
        Long getSessionId();
        String getExerciseName();
        MuscleGroup getMuscleGroup();
        Long getSetCount();
        Long getReps();
        Double getMaxWeightKg();
    }

    @Query("""
            select ws.id as sessionId, e.name as exerciseName, e.muscleGroup as muscleGroup,
                   count(s.id) as setCount,
                   sum(s.reps) as reps, max(s.weightKg) as maxWeightKg
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.id in :sessionIds
            group by ws.id, e.id, e.name, e.muscleGroup
            order by ws.id, e.name
            """)
    List<FeedExerciseSummary> feedExerciseSummary(@Param("sessionIds") Collection<Long> sessionIds);

    @Query("select max(s.weightKg) from WorkoutSet s where s.session.user.id = :userId and s.exercise.id = :exerciseId")
    Double maxWeight(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId);

    @Query("""
            select s.exercise.id, max(s.weightKg) from WorkoutSet s
            where s.session.user.id = :userId and s.exercise.id in :exerciseIds
            group by s.exercise.id
            """)
    List<Object[]> maxWeightsByExercises(@Param("userId") Long userId, @Param("exerciseIds") Collection<Long> exerciseIds);

    /** Serie para la gráfica "Fuerza por ejercicio" (RF-13). Filas: [finishedAt, mejor peso]. */
    @Query("""
            select ws.finishedAt, max(s.weightKg) from WorkoutSet s join s.session ws
            where ws.user.id = :userId and s.exercise.id = :exerciseId and ws.finishedAt >= :from
            group by ws.id, ws.finishedAt order by ws.finishedAt
            """)
    List<Object[]> strengthSeries(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId, @Param("from") Instant from);

    @Query("select distinct s.exercise from WorkoutSet s where s.session.user.id = :userId")
    List<Exercise> trainedExercises(@Param("userId") Long userId);

    interface MuscleExerciseSummary {
        Long getExerciseId();
        String getExerciseName();
        Long getSetCount();
        Double getTotalVolumeKg();
        Double getBestEstimatedOneRmKg();
    }

    @Query("""
            select e.id as exerciseId, e.name as exerciseName, count(s.id) as setCount,
                   sum(s.weightKg * s.reps) as totalVolumeKg,
                   max(case when s.reps between 1 and 10 and s.weightKg > 0
                       then s.weightKg * (1.0 + s.reps / 30.0) else 0.0 end) as bestEstimatedOneRmKg
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id = :userId and e.muscleGroup = :muscle and e.rankable = true
            group by e.id, e.name order by e.name
            """)
    List<MuscleExerciseSummary> trainedExercisesByMuscle(@Param("userId") Long userId,
                                                         @Param("muscle") MuscleGroup muscle);

    @Query("""
            select e.liftKey, max(s.weightKg * (1.0 + s.reps / 30.0))
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id = :userId and e.liftKey is not null
              and s.reps between 1 and 10 and s.weightKg > 0
            group by e.liftKey
            """)
    List<Object[]> bestEstimatedLiftsByUserId(@Param("userId") Long userId);

    @Query("""
            select ws.user.id, e.liftKey, max(s.weightKg * (1.0 + s.reps / 30.0))
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id in :userIds and e.liftKey is not null
              and s.reps between 1 and 10 and s.weightKg > 0
            group by ws.user.id, e.liftKey
            """)
    List<Object[]> bestEstimatedLiftsByUsers(@Param("userIds") Collection<Long> userIds);

    @Query("""
            select ws.user.id, e.muscleGroup, max(s.weightKg * (1.0 + s.reps / 30.0))
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id in :userIds and ws.finishedAt >= :from and e.rankable = true
              and e.muscleGroup <> com.berserkgym.exercise.MuscleGroup.CARDIO
              and s.reps between 1 and 10 and s.weightKg > 0
            group by ws.user.id, e.muscleGroup
            """)
    List<Object[]> bestMuscleLiftsSince(@Param("userIds") List<Long> userIds, @Param("from") Instant from);

    @Query("""
            select e.muscleGroup, sum(s.weightKg * s.reps),
                   max(case when s.reps > 0 and s.weightKg > 0
                       then s.weightKg * (1.0 + s.reps / 30.0) else 0.0 end)
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id = :userId and e.rankable = true
              and e.muscleGroup <> com.berserkgym.exercise.MuscleGroup.CARDIO
            group by e.muscleGroup
            """)
    List<Object[]> muscleStatsByUserId(@Param("userId") Long userId);

    @Query("""
            select ws.user.id, e.muscleGroup, max(s.weightKg * (1.0 + s.reps / 30.0))
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id in :userIds and e.rankable = true
              and e.muscleGroup <> com.berserkgym.exercise.MuscleGroup.CARDIO
              and s.reps between 1 and 10 and s.weightKg > 0
            group by ws.user.id, e.muscleGroup
            """)
    List<Object[]> bestMuscleLiftsByUsers(@Param("userIds") List<Long> userIds);

    interface PreviousExerciseSet {
        Long getExerciseId();
        String getExerciseName();
        Instant getFinishedAt();
        Integer getSetNumber();
        Integer getReps();
        Double getWeightKg();
        SetType getSetType();
    }

    @Query("""
            select e.id as exerciseId, e.name as exerciseName, ws.finishedAt as finishedAt,
                   s.setNumber as setNumber, s.reps as reps, s.weightKg as weightKg, s.setType as setType
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id = :userId and e.id in :exerciseIds
              and ws.finishedAt = (
                  select max(ws2.finishedAt) from WorkoutSet s2 join s2.session ws2
                  where ws2.user.id = :userId and s2.exercise.id = e.id
              )
              and ws.id = (
                  select max(ws3.id) from WorkoutSet s3 join s3.session ws3
                  where ws3.user.id = :userId and s3.exercise.id = e.id and ws3.finishedAt = ws.finishedAt
              )
            order by e.id, s.setNumber
            """)
    List<PreviousExerciseSet> previousSetsByExercise(@Param("userId") Long userId,
                                                     @Param("exerciseIds") List<Long> exerciseIds);

    /**
     * "El muro de fuerza": mejor marca por levantamiento clave (banca, sentadilla, peso muerto).
     * Filas: [userId, liftKey, mejor peso].
     */
    @Query("""
            select ws.user.id, e.liftKey, max(s.weightKg) from WorkoutSet s join s.session ws join s.exercise e
            where e.liftKey is not null and ws.finishedAt >= :from and ws.finishedAt < :to
            group by ws.user.id, e.liftKey
            """)
    List<Object[]> bestLiftsBetween(@Param("from") Instant from, @Param("to") Instant to);
}
