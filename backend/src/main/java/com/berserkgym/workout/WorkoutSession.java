package com.berserkgym.workout;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.routine.Routine;
import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Entrenamiento completado. También es la publicación del feed social (RF-11). */
@Entity
@Table(name = "workout_sessions")
@Getter
@Setter
@NoArgsConstructor
public class WorkoutSession {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "routine_id")
    private Routine routine;

    @Column(nullable = false)
    private String title;

    private String note;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt;

    @Column(name = "finished_at", nullable = false)
    private Instant finishedAt;

    @Column(name = "duration_min", nullable = false)
    private int durationMin;

    @Column(name = "total_volume_kg", nullable = false)
    private double totalVolumeKg;

    @Column(name = "exercise_count", nullable = false)
    private int exerciseCount;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pr_exercise_id")
    private Exercise prExercise;

    @Column(name = "pr_weight_kg")
    private Double prWeightKg;

    @Column(columnDefinition = "TEXT")
    private String photos;

    @Column(name = "client_mutation_id")
    private UUID clientMutationId;

    @Column(name = "completion_result", columnDefinition = "TEXT")
    private String completionResult;

    @OneToMany(mappedBy = "session", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<WorkoutSet> sets = new ArrayList<>();

    public void addSet(WorkoutSet set) {
        set.setSession(this);
        sets.add(set);
    }
}
