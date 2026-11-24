package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.challenge.ChallengeParticipantRepository;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.RankService.MuscleRank;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class MedalServiceTest {

    @Test
    void exposesBuiltInMedalsAlongsideCustomDefinitions() {
        assertThat(MedalService.systemMedalDefinitions())
                .extracting(MedalService.SystemMedalDefinition::code)
                .contains("FIRST_IRON", "CONSTANCY", "BALANCE", "CHALLENGER")
                .hasSize(12);
    }

    @Test
    void calculatesGlobalMonthlyMedalProgressFromCurrentMonthWorkouts() {
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        StreakService streaks = mock(StreakService.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);

        MedalDefinition definition = new MedalDefinition();
        definition.setId(42L);
        definition.setName("Constancia del mes");
        definition.setDescription("Entrenar 20 veces durante el mes.");
        definition.setIcon("calendar");
        definition.setMetric(MedalMetric.MONTHLY_WORKOUTS);
        definition.setTarget(20);

        when(sessions.countByUserId(7L)).thenReturn(1L);
        when(sessions.countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(eq(7L), any(), any())).thenReturn(1L);
        when(sessions.totalVolume(7L)).thenReturn(100.0);
        when(streaks.view(7L)).thenReturn(new StreakView(1, 1, null, false, 0, false, null, false));
        when(friendships.friendIds(7L)).thenReturn(List.of());
        when(participants.countByUserIdAndCompletedTrue(7L)).thenReturn(0L);
        when(definitions.findByActiveTrueOrderById()).thenReturn(List.of(definition));

        MedalService service = new MedalService(sessions, streaks, friendships, participants, definitions, clock);
        var medal = service.medals(7L, List.of()).stream().filter(item -> item.code().equals("CUSTOM_42"))
                .findFirst().orElseThrow();

        assertThat(medal.progress()).isEqualTo(1);
        assertThat(medal.target()).isEqualTo(20);
        assertThat(medal.earned()).isFalse();
        assertThat(medal.criterion()).isEqualTo("Entrenos del mes");
        assertThat(medal.custom()).isTrue();
    }

    @Test
    void calculatesCustomMetricFromItsSelectedAutomaticSource() {
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        StreakService streaks = mock(StreakService.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        MedalDefinitionRepository definitions = mock(MedalDefinitionRepository.class);
        MedalMetricDefinition metric = new MedalMetricDefinition();
        metric.setName("Músculos activos");
        metric.setSourceMetric(MedalMetric.BALANCED_MUSCLES);
        MedalDefinition definition = new MedalDefinition();
        definition.setId(43L);
        definition.setName("Equilibrio personal");
        definition.setDescription("Sube dos músculos.");
        definition.setIcon("scale");
        definition.setMetric(MedalMetric.WORKOUTS);
        definition.setMetricDefinition(metric);
        definition.setTarget(2);
        when(streaks.view(7L)).thenReturn(new StreakView(0, 0, null, false, 1, false, null, false));
        when(definitions.findByActiveTrueOrderById()).thenReturn(List.of(definition));

        MedalService service = new MedalService(sessions, streaks, friendships, participants, definitions,
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));
        MuscleRank chest = new MuscleRank(MuscleGroup.CHEST, 2, "BASE", 5_000, 80, 15_000.0, 10_000.0,
                0, null, null, null, 0, 0, "NONE");
        MuscleRank back = new MuscleRank(MuscleGroup.BACK, 2, "BASE", 5_000, 90, 15_000.0, 10_000.0,
                0, null, null, null, 0, 0, "NONE");

        var medal = service.medals(7L, List.of(chest, back)).stream()
                .filter(item -> item.code().equals("CUSTOM_43")).findFirst().orElseThrow();

        assertThat(medal.progress()).isEqualTo(2);
        assertThat(medal.earned()).isTrue();
        assertThat(medal.criterion()).isEqualTo("Músculos activos");
    }
}
