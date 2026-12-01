package com.berserkgym.routine;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.DayOfWeek;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "routines")
@Getter
@Setter
@NoArgsConstructor
public class Routine {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    private String objective;

    /** Etiqueta visual: "Cuerpo completo", "Torso", "Pierna y glúteo"... */
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Level level = Level.ALL;

    @Column(name = "duration_min")
    private Integer durationMin;

    @Column(name = "image_url")
    private String imageUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RoutineKind kind;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Visibility visibility = Visibility.PRIVATE;

    @Column(nullable = false)
    private boolean featured;

    @Column(nullable = false)
    private boolean draft;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id")
    private User owner;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "assigned_to_id")
    private User assignedTo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "plan_id")
    private TrainingPlan plan;

    /** Días programados, p. ej. "MONDAY,THURSDAY". */
    @Column(name = "schedule_days")
    private String scheduleDays;

    @Column(name = "coach_note")
    private String coachNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "source_routine_id")
    private Routine sourceRoutine;

    @Column(name = "save_count", nullable = false)
    private int saveCount;

    @Column(name = "last_performed_at")
    private Instant lastPerformedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @OneToMany(mappedBy = "routine", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    private List<RoutineExercise> exercises = new ArrayList<>();

    public List<DayOfWeek> scheduleDaysList() {
        if (scheduleDays == null || scheduleDays.isBlank()) {
            return List.of();
        }
        return Arrays.stream(scheduleDays.split(",")).map(String::trim).map(DayOfWeek::valueOf).sorted().toList();
    }

    public void setScheduleDaysList(List<DayOfWeek> days) {
        this.scheduleDays = days == null || days.isEmpty() ? null
                : days.stream().distinct().sorted().map(DayOfWeek::name).collect(Collectors.joining(","));
    }

    public void replaceExercises(List<RoutineExercise> items) {
        exercises.clear();
        int pos = 1;
        for (RoutineExercise item : items) {
            item.setRoutine(this);
            item.setPosition(pos++);
            exercises.add(item);
        }
    }

    public List<RoutineExercise> effectiveExercises() {
        return exercises.isEmpty() && sourceRoutine != null
                ? sourceRoutine.effectiveExercises()
                : exercises;
    }
}
