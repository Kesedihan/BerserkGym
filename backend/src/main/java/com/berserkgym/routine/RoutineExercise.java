package com.berserkgym.routine;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.workout.SetType;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;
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

    @OneToMany(mappedBy = "routineExercise", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<RoutineExerciseSet> exerciseSets = new ArrayList<>();

    public List<SetType> setTypes() {
        if (exerciseSets.isEmpty()) {
            return java.util.Collections.nCopies(sets, SetType.NORMAL);
        }
        return exerciseSets.stream().map(RoutineExerciseSet::getSetType).toList();
    }

    public void replaceSetTypes(List<SetType> setTypes) {
        exerciseSets.clear();
        int position = 1;
        for (SetType setType : setTypes) {
            RoutineExerciseSet item = new RoutineExerciseSet();
            item.setRoutineExercise(this);
            item.setPosition(position++);
            item.setSetType(setType == null ? SetType.NORMAL : setType);
            exerciseSets.add(item);
        }
        sets = setTypes.size();
    }

    public RoutineExercise copy() {
        RoutineExercise c = new RoutineExercise();
        c.setExercise(exercise);
        c.setSets(sets);
        c.setReps(reps);
        c.setWeightKg(weightKg);
        c.setRestSec(restSec);
        c.setNote(note);
        c.replaceSetTypes(setTypes());
        return c;
    }
}
