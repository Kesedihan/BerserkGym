package com.berserkgym.workout;

import com.berserkgym.exercise.Exercise;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutSetRepository extends JpaRepository<WorkoutSet, Long> {

    @Query("select max(s.weightKg) from WorkoutSet s where s.session.user.id = :userId and s.exercise.id = :exerciseId")
    Double maxWeight(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId);

    /** Serie para la gráfica "Fuerza por ejercicio" (RF-13). Filas: [finishedAt, mejor peso]. */
    @Query("""
            select ws.finishedAt, max(s.weightKg) from WorkoutSet s join s.session ws
            where ws.user.id = :userId and s.exercise.id = :exerciseId and ws.finishedAt >= :from
            group by ws.id, ws.finishedAt order by ws.finishedAt
            """)
    List<Object[]> strengthSeries(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId, @Param("from") Instant from);

    @Query("select distinct s.exercise from WorkoutSet s where s.session.user.id = :userId")
    List<Exercise> trainedExercises(@Param("userId") Long userId);

    @Query("""
            select e.liftKey, max(s.weightKg * (1.0 + s.reps / 30.0))
            from WorkoutSet s join s.session ws join s.exercise e
            where ws.user.id = :userId and e.liftKey is not null
              and s.reps between 1 and 10 and s.weightKg > 0
            group by e.liftKey
            """)
    List<Object[]> bestEstimatedLiftsByUserId(@Param("userId") Long userId);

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
