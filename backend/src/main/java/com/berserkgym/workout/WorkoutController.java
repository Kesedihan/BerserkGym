package com.berserkgym.workout;

import com.berserkgym.common.ApiException;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.security.AuthUser;
import com.berserkgym.workout.WorkoutDtos.*;
import jakarta.validation.Valid;
import java.util.Arrays;
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/workouts")
public class WorkoutController {

    private final WorkoutService service;

    public WorkoutController(WorkoutService service) {
        this.service = service;
    }

    /** CU-02: "Completar Entrenamiento". */
    @PostMapping
    public ResponseEntity<WorkoutCompleted> complete(@AuthenticationPrincipal AuthUser me,
                                                      @Valid @RequestBody CompleteWorkoutRequest req) {
        if (req.clientMutationId() != null) {
            var prior = service.completion(me.id(), req.clientMutationId());
            if (prior.isPresent()) return ResponseEntity.ok(prior.get());
        }
        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(service.complete(me.id(), req));
        } catch (DataIntegrityViolationException e) {
            if (req.clientMutationId() == null) throw e;
            return service.completion(me.id(), req.clientMutationId())
                    .map(ResponseEntity::ok)
                    .orElseThrow(() -> e);
        }
    }

    @GetMapping("/mine")
    public List<WorkoutSummary> history(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "0") int page,
                                        @RequestParam(defaultValue = "20") int size) {
        return service.history(me.id(), page, size);
    }

    @GetMapping("/progression")
    public List<ProgressionAdvice> progression(@AuthenticationPrincipal AuthUser me,
                                               @RequestParam String exerciseIds) {
        List<Long> ids;
        try {
            ids = exerciseIds.isBlank() ? List.of()
                    : Arrays.stream(exerciseIds.split(",")).map(String::trim).map(Long::valueOf).toList();
        } catch (NumberFormatException ex) {
            throw ApiException.badRequest("INVALID_EXERCISE_IDS", "La lista de ejercicios no es válida");
        }
        return service.progression(me.id(), ids);
    }

    @GetMapping("/{id}")
    public WorkoutDetail detail(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.detail(me.id(), id, me.isAdmin());
    }

    @GetMapping("/strength")
    public StrengthSeries strength(@AuthenticationPrincipal AuthUser me, @RequestParam Long exerciseId,
                                   @RequestParam(defaultValue = "3") int months) {
        return service.strength(me.id(), exerciseId, Math.max(1, Math.min(months, 24)));
    }

    @GetMapping("/exercises")
    public List<TrainedExercise> trainedExercises(@AuthenticationPrincipal AuthUser me) {
        return service.trainedExercises(me.id());
    }

    @GetMapping("/muscles/{muscle}/exercises")
    public List<MuscleExercise> trainedExercisesByMuscle(@AuthenticationPrincipal AuthUser me,
                                                         @PathVariable MuscleGroup muscle) {
        return service.trainedExercisesByMuscle(me.id(), muscle);
    }
}
