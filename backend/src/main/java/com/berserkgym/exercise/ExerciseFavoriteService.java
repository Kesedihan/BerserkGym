package com.berserkgym.exercise;

import com.berserkgym.common.ApiException;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ExerciseFavoriteService {

    private final ExerciseFavoriteRepository favorites;
    private final ExerciseRepository exercises;
    private final UserRepository users;
    private final Clock clock;

    public ExerciseFavoriteService(ExerciseFavoriteRepository favorites, ExerciseRepository exercises,
                                   UserRepository users, Clock clock) {
        this.favorites = favorites;
        this.exercises = exercises;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<Long> list(Long userId) {
        return favorites.findExerciseIdsByUserId(userId);
    }

    @Transactional
    public void save(Long userId, Long exerciseId) {
        Exercise exercise = exercises.findById(exerciseId).filter(Exercise::isActive)
                .orElseThrow(() -> ApiException.notFound("Ejercicio"));
        if (!favorites.existsFavorite(userId, exerciseId)) {
            favorites.save(new ExerciseFavorite(users.getReferenceById(userId), exercise, clock.instant()));
        }
    }

    @Transactional
    public void remove(Long userId, Long exerciseId) {
        favorites.deleteFavorite(userId, exerciseId);
    }
}
