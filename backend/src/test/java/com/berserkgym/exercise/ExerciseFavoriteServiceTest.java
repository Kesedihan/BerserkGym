package com.berserkgym.exercise;

import static org.mockito.Mockito.*;

import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ExerciseFavoriteServiceTest {

    @Mock ExerciseFavoriteRepository favorites;
    @Mock ExerciseRepository exercises;
    @Mock UserRepository users;

    private ExerciseFavoriteService service() {
        return new ExerciseFavoriteService(favorites, exercises, users,
                Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void savesAnActiveExerciseForTheCurrentUser() {
        Exercise exercise = new Exercise();
        when(exercises.findById(12L)).thenReturn(Optional.of(exercise));
        when(favorites.existsFavorite(7L, 12L)).thenReturn(false);
        User user = new User();
        when(users.getReferenceById(7L)).thenReturn(user);

        service().save(7L, 12L);

        ArgumentCaptor<ExerciseFavorite> saved = ArgumentCaptor.forClass(ExerciseFavorite.class);
        verify(favorites).save(saved.capture());
        org.assertj.core.api.Assertions.assertThat(saved.getValue().getUser()).isSameAs(user);
        org.assertj.core.api.Assertions.assertThat(saved.getValue().getExercise()).isSameAs(exercise);
    }

    @Test
    void savingTheSameExerciseAgainDoesNotCreateAnotherFavorite() {
        when(exercises.findById(12L)).thenReturn(Optional.of(new Exercise()));
        when(favorites.existsFavorite(7L, 12L)).thenReturn(true);

        service().save(7L, 12L);

        verify(favorites, never()).save(any());
    }
}
