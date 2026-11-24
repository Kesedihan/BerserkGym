package com.berserkgym.user;

import com.berserkgym.security.AuthUser;
import com.berserkgym.social.SocialService;
import com.berserkgym.social.SocialService.ConnectionType;
import com.berserkgym.workout.WorkoutDtos.*;
import com.berserkgym.workout.WorkoutService;
import java.time.LocalDate;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/profiles/{profileId}")
public class PublicProfileController {

    private final ProfileService profiles;
    private final SocialService social;
    private final WorkoutService workouts;

    public PublicProfileController(ProfileService profiles, SocialService social, WorkoutService workouts) {
        this.profiles = profiles;
        this.social = social;
        this.workouts = workouts;
    }

    @GetMapping
    public ProfileService.PublicProfileView profile(@AuthenticationPrincipal AuthUser me,
                                                     @PathVariable Long profileId) {
        return profiles.profile(profileId, me.id());
    }

    @GetMapping("/weight")
    public MeController.WeightSeries weight(@PathVariable Long profileId,
                                            @RequestParam(defaultValue = "3") int months) {
        return profiles.weight(profileId, months);
    }

    @GetMapping("/ranks")
    public ProfileService.PublicRanksView ranks(@PathVariable Long profileId) {
        return profiles.ranks(profileId);
    }

    @GetMapping("/attendance")
    public List<LocalDate> attendance(@PathVariable Long profileId,
                                      @RequestParam(defaultValue = "6") int months) {
        return profiles.attendance(profileId, months);
    }

    @GetMapping("/exercises")
    public List<TrainedExercise> exercises(@PathVariable Long profileId) {
        profiles.requireAthlete(profileId);
        return workouts.trainedExercises(profileId);
    }

    @GetMapping("/strength")
    public StrengthSeries strength(@PathVariable Long profileId, @RequestParam Long exerciseId,
                                   @RequestParam(defaultValue = "3") int months) {
        profiles.requireAthlete(profileId);
        boolean trained = workouts.trainedExercises(profileId).stream()
                .anyMatch(exercise -> exercise.id().equals(exerciseId));
        if (!trained) {
            throw com.berserkgym.common.ApiException.notFound("Ejercicio entrenado");
        }
        return workouts.strength(profileId, exerciseId, Math.max(1, Math.min(months, 24)));
    }

    @GetMapping("/workouts")
    public List<WorkoutSummary> workouts(@PathVariable Long profileId,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "20") int size) {
        profiles.requireAthlete(profileId);
        return this.workouts.history(profileId, Math.max(0, page), Math.max(1, Math.min(size, 50)));
    }

    @GetMapping("/workouts/{workoutId}")
    public WorkoutDetail workout(@PathVariable Long profileId, @PathVariable Long workoutId) {
        profiles.requireAthlete(profileId);
        return workouts.profileDetail(profileId, workoutId);
    }

    @GetMapping("/connections")
    public List<UserSummary> connections(@PathVariable Long profileId,
                                         @RequestParam(defaultValue = "FRIENDS") ConnectionType type,
                                         @RequestParam(defaultValue = "0") int page,
                                         @RequestParam(defaultValue = "20") int size) {
        profiles.requireAthlete(profileId);
        return social.connections(profileId, type, page, size);
    }
}
