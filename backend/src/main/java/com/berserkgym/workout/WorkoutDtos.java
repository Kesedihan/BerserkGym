package com.berserkgym.workout;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.gamification.RankService.RankUp;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService.LevelInfo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class WorkoutDtos {

    private WorkoutDtos() {}

    public record SetRequest(@NotNull Long exerciseId, @Min(1) @Max(50) Integer setNumber,
                             @Min(0) @Max(200) int reps, @DecimalMin("0") @DecimalMax("1000") double weightKg,
                             SetType setType) {
        public SetRequest(Long exerciseId, Integer setNumber, int reps, double weightKg) {
            this(exerciseId, setNumber, reps, weightKg, SetType.NORMAL);
        }
    }

    /** RF-08 / CU-02: el cliente envía todas las series al pulsar "Completar entrenamiento". */
    public record CompleteWorkoutRequest(Long routineId, @Size(max = 100) String title, @Size(max = 300) String note,
                                         Instant startedAt, Instant finishedAt, @Min(1) @Max(600) Integer durationMin,
                                         @NotEmpty @Size(max = 300) @Valid List<SetRequest> sets,
                                         @Size(max = 3) List<String> images,
                                         UUID clientMutationId) {}

    public record PersonalRecord(Long exerciseId, String exerciseName, double weightKg, Double previousKg) {}

    public record WorkoutCompleted(Long sessionId, double totalVolumeKg, int durationMin, int xpGained, LevelInfo level,
                                   boolean leveledUp, StreakView streak, List<RankUp> rankUps, PersonalRecord personalRecord,
                                   List<String> completedChallenges) {}

    public record WorkoutSummary(Long id, String title, Long routineId, String note, Instant startedAt, Instant finishedAt,
                                 int durationMin, double totalVolumeKg, int exerciseCount, String prExerciseName,
                                 Double prWeightKg) {
        public static WorkoutSummary of(WorkoutSession s) {
            return new WorkoutSummary(s.getId(), s.getTitle(), s.getRoutine() == null ? null : s.getRoutine().getId(),
                    s.getNote(), s.getStartedAt(), s.getFinishedAt(), s.getDurationMin(), s.getTotalVolumeKg(),
                    s.getExerciseCount(), s.getPrExercise() == null ? null : s.getPrExercise().getName(), s.getPrWeightKg());
        }
    }

    public record SetDto(int setNumber, int reps, double weightKg, SetType setType) {
        public SetDto(int setNumber, int reps, double weightKg) {
            this(setNumber, reps, weightKg, SetType.NORMAL);
        }
    }

    public record ExerciseLog(Long exerciseId, String name, MuscleGroup muscleGroup, List<SetDto> sets) {}

    public record WorkoutDetail(WorkoutSummary workout, List<ExerciseLog> exercises) {}

    public record StrengthPoint(Instant date, double weightKg) {}

    public record StrengthSeries(Long exerciseId, String exerciseName, List<StrengthPoint> points, Double first, Double last) {}

    public record TrainedExercise(Long id, String name, MuscleGroup muscleGroup) {}

    public record MuscleExercise(Long id, String name, long setCount, double totalVolumeKg,
                                 double bestEstimatedOneRmKg) {}

    public record ProgressionAdvice(Long exerciseId, String exerciseName, Instant previousAt, List<SetDto> previousSets,
                                    double suggestedWeightKg, int suggestedReps, String recommendation) {}
}
