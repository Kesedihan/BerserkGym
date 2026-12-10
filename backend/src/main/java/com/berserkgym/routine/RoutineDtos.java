package com.berserkgym.routine;

import com.berserkgym.exercise.ExerciseDto;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.SetType;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class RoutineDtos {

    private RoutineDtos() {}

    public record RoutineSummary(Long id, String name, String description, String objective, String category, Level level,
                                 Integer durationMin, int exerciseCount, String imageUrl, RoutineKind kind,
                                 Visibility visibility, boolean featured, boolean draft, UserSummary owner,
                                 UserSummary assignedTo, int saveCount, Instant lastPerformedAt,
                                 List<DayOfWeek> scheduleDays, int unavailableCount, Instant createdAt) {

        public static RoutineSummary of(Routine r) {
            List<RoutineExercise> exercises = r.effectiveExercises();
            int unavailable = (int) exercises.stream().filter(re -> !re.getExercise().isAvailable()).count();
            return new RoutineSummary(r.getId(), r.getName(), r.getDescription(), r.getObjective(), r.getCategory(),
                    r.getLevel(), r.getDurationMin(), exercises.size(), r.getImageUrl(), r.getKind(),
                    r.getVisibility(), r.isFeatured(), r.isDraft(), UserSummary.of(r.getOwner()),
                    UserSummary.of(r.getAssignedTo()), r.getSaveCount(), r.getLastPerformedAt(),
                    r.scheduleDaysList(), unavailable, r.getCreatedAt());
        }

        public static RoutineSummary publicTemplateOf(Routine r) {
            RoutineSummary summary = of(r);
            return new RoutineSummary(summary.id(), summary.name(), summary.description(), summary.objective(),
                    summary.category(), summary.level(), summary.durationMin(), summary.exerciseCount(),
                    summary.imageUrl(), summary.kind(), summary.visibility(), summary.featured(), summary.draft(),
                    null, null, summary.saveCount(), null, List.of(), summary.unavailableCount(), summary.createdAt());
        }
    }

    public record RoutineExerciseDto(Long id, int position, int sets, int reps, Double weightKg, Integer restSec,
                                     String note, List<SetType> setTypes, ExerciseDto exercise) {
        public static RoutineExerciseDto of(RoutineExercise re) {
            return new RoutineExerciseDto(re.getId(), re.getPosition(), re.getSets(), re.getReps(), re.getWeightKg(),
                    re.getRestSec(), re.getNote(), re.setTypes(), ExerciseDto.of(re.getExercise()));
        }
    }

    public record RoutineDetail(RoutineSummary routine, String coachNote, Long planId, String planName,
                                List<RoutineExerciseDto> exercises) {
        public static RoutineDetail of(Routine r) {
            return new RoutineDetail(RoutineSummary.of(r), r.getCoachNote(),
                    r.getPlan() == null ? null : r.getPlan().getId(),
                    r.getPlan() == null ? null : r.getPlan().getName(),
                    r.effectiveExercises().stream().map(RoutineExerciseDto::of).toList());
        }
    }

    public record RoutineExerciseRequest(@NotNull Long exerciseId, @Min(1) @Max(100) int sets, @Min(1) @Max(100) int reps,
                                         @DecimalMin("0") @DecimalMax("1000") Double weightKg,
                                         @Min(0) @Max(900) Integer restSec, @Size(max = 200) String note,
                                         @Size(max = 100) List<SetType> setTypes) {}

    /** Petición común para atletas y administración. Los campos de administración se ignoran para atletas. */
    public record RoutineRequest(
            @NotBlank @Size(max = 100) String name,
            @Size(max = 300) String description,
            @Size(max = 200) String objective,
            @Size(max = 60) String category,
            Level level,
            @Min(5) @Max(300) Integer durationMin,
            @Size(max = 500) String imageUrl,
            Visibility visibility,
            @NotEmpty @Valid List<RoutineExerciseRequest> exercises,
            // --- solo administración ---
            RoutineKind kind,
            Boolean featured,
            Boolean draft,
            Long assignedToId,
            Long planId,
            List<DayOfWeek> scheduleDays,
            @Size(max = 500) String coachNote) {}

    public record RoutineScheduleRequest(@NotNull @Size(max = 7) List<DayOfWeek> scheduleDays) {}

    public record PlanDto(Long id, String name, String objective, UserSummary athlete, UserSummary coach,
                          LocalDate startDate, LocalDate endDate, int sessionsPerWeek, int totalWeeks, int currentWeek,
                          long sessionsDone, int sessionsTotal, boolean active) {}

    public record PlanRequest(@NotNull Long athleteId, @NotBlank @Size(max = 100) String name,
                              @Size(max = 200) String objective, @NotNull LocalDate startDate,
                              @NotNull LocalDate endDate, @Min(1) @Max(7) int sessionsPerWeek) {}

    public record RoutineAssignmentRequest(@NotNull Long assignedToId, Long planId,
                                           List<DayOfWeek> scheduleDays, @Size(max = 500) String coachNote) {}

    /** Pestaña "Entrenador" del atleta (RF-07 / HU-05). */
    public record CoachView(PlanDto plan, List<RoutineSummary> routines, List<RoutineDetail> routineDetails,
                            RoutineDetail today, DayOfWeek todayDay, String latestNote, UserSummary coach) {}
}
