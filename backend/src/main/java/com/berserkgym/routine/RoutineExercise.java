package com.berserkgym.routine;

import com.berserkgym.exercise.Exercise;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "routine_exercises")
@Getter
@Setter
@NoArgsConstructor
public class RoutineExercise {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "routine_id")
    private Routine routine;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "exercise_id")
    private Exercise exercise;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private int sets;

    @Column(nullable = false)
    private int reps;

    /** Peso total en barra/polea; peso por mancuerna en ejercicios de peso libre. */
    @Column(name = "weight_kg")
    private Double weightKg;

    @Column(name = "rest_sec")
    private Integer restSec;

    private String note;

    public RoutineExercise copy() {
        RoutineExercise c = new RoutineExercise();
        c.setExercise(exercise);
        c.setSets(sets);
        c.setReps(reps);
        c.setWeightKg(weightKg);
        c.setRestSec(restSec);
        c.setNote(note);
        return c;
    }
}
