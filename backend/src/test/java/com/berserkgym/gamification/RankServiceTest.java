package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RankServiceTest {

    @Mock MuscleProgressRepository progress;
    @Mock NotificationService notifications;

    private RankService ranks;

    @BeforeEach
    void setUp() {
        ranks = new RankService(progress, notifications,
                Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void appliesExerciseVolumeAndReturnsTheMuscleRankUp() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        var result = ranks.apply(user, Map.of(MuscleGroup.CHEST, 5_000.0), Map.of(MuscleGroup.CHEST, 100.0));

        assertThat(result).containsExactly(new RankService.RankUp(MuscleGroup.CHEST, 1, 2));
        ArgumentCaptor<MuscleProgress> saved = ArgumentCaptor.forClass(MuscleProgress.class);
        verify(progress).save(saved.capture());
        assertThat(saved.getValue().getTotalVolumeKg()).isEqualTo(5_000.0);
    }

    @Test
    void cardioDoesNotAdvanceOrAppearAsAMuscleStrengthRank() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        assertThat(ranks.apply(user, Map.of(MuscleGroup.CARDIO, 20_000.0), Map.of(MuscleGroup.CARDIO, 100.0))).isEmpty();
        assertThat(ranks.ranks(5L)).extracting(RankService.MuscleRank::muscle).doesNotContain(MuscleGroup.CARDIO);
        verify(progress, never()).save(any());
    }
}
