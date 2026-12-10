package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.exercise.Exercise.LiftKey;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.user.StrengthReferenceSex;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.ArrayList;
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
    @Mock WorkoutSetRepository workoutSets;
    @Mock StrengthStandards strengthStandards;
    @Mock UserRepository users;

    private RankService ranks;

    @BeforeEach
    void setUp() {
        ranks = new RankService(progress, notifications, Clock.fixed(Instant.parse("2026-01-01T00:00:00Z"), ZoneOffset.UTC),
                workoutSets, strengthStandards, users);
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
        assertThat(ranks.ranks(user)).extracting(RankService.MuscleRank::muscle).doesNotContain(MuscleGroup.CARDIO);
        verify(progress, never()).save(any());
    }

    @Test
    void showsTheRefinedMuscleGroupsInsteadOfGenericArmsAndLegs() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        assertThat(ranks.ranks(user)).extracting(RankService.MuscleRank::muscle)
                .contains(MuscleGroup.BICEPS, MuscleGroup.TRICEPS, MuscleGroup.FOREARMS,
                        MuscleGroup.QUADRICEPS, MuscleGroup.HAMSTRINGS)
                .doesNotContain(MuscleGroup.ARMS, MuscleGroup.LEGS, MuscleGroup.CARDIO);
    }

    @Test
    void returnsPersonalMuscleMaximaWithoutCohortBenchmarks() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());
        when(workoutSets.muscleStatsByUserId(5L))
                .thenReturn(List.<Object[]>of(new Object[]{MuscleGroup.CHEST, 1_000.0, 100.0}));

        var chest = ranks.ranks(user).stream()
                .filter(rank -> rank.muscle() == MuscleGroup.CHEST)
                .findFirst().orElseThrow();

        assertThat(chest.bestOneRm()).isEqualTo(100.0);
        assertThat(chest.percentile()).isNull();
        verifyNoInteractions(strengthStandards, users);
    }

    @Test
    void gluteVolumeAdvancesTheGluteRankIndependentlyFromLegs() {
        User user = new User();
        user.setId(5L);
        when(progress.findByUserId(5L)).thenReturn(List.of());

        var result = ranks.apply(user, Map.of(MuscleGroup.GLUTES, 5_000.0), Map.of(MuscleGroup.GLUTES, 80.0));

        assertThat(result).containsExactly(new RankService.RankUp(MuscleGroup.GLUTES, 1, 2));
        ArgumentCaptor<MuscleProgress> saved = ArgumentCaptor.forClass(MuscleProgress.class);
        verify(progress).save(saved.capture());
        assertThat(saved.getValue().getMuscleGroup()).isEqualTo(MuscleGroup.GLUTES);
    }

    @Test
    void ranksBenchmarkLiftsByEstimatedOneRmRelativeToBodyweight() {
        User user = new User();
        user.setId(5L);
        user.setWeightKg(80.0);
        user.setBirthYear(1990);
        user.setStrengthReferenceSex(StrengthReferenceSex.M);
        when(workoutSets.bestEstimatedLiftsByUserId(5L))
                .thenReturn(List.<Object[]>of(new Object[]{LiftKey.BENCH, 110.0}));
        when(strengthStandards.find(StrengthReferenceSex.M, 1990, 80.0, LiftKey.BENCH,
                LocalDate.of(2026, 1, 1)))
                .thenReturn(Optional.of(new StrengthStandards.Benchmark(List.of(80.0, 100.0, 120.0, 140.0),
                        500, "18-39", 80)));

        var bench = ranks.strengthLifts(user).getFirst();

        assertThat(bench.estimatedOneRmKg()).isEqualTo(110.0);
        assertThat(bench.relativeToBodyweight()).isEqualTo(1.375);
        assertThat(bench.level()).isEqualTo(3);
        assertThat(bench.nextLevelAtKg()).isEqualTo(120.0);
        assertThat(bench.remainingKg()).isEqualTo(10.0);
        assertThat(bench.progressPct()).isEqualTo(50);
        assertThat(bench.sampleSize()).isEqualTo(500);
    }

    @Test
    void ranksMusclesAgainstUsersWithSameSexAndWeightAndIncludesTheOverallPercentile() {
        User user = rankedUser(5L, 80.0);
        User peer = rankedUser(6L, 85.0);
        List<User> cohort = new ArrayList<>(List.of(user, peer));
        for (long id = 7; id <= 14; id++) {
            cohort.add(rankedUser(id, 85.0));
        }
        List<Long> cohortIds = cohort.stream().map(User::getId).toList();
        MuscleProgress userChest = muscleProgress(user, MuscleGroup.CHEST, 100.0, 1.25);
        MuscleProgress peerChest = muscleProgress(peer, MuscleGroup.CHEST, 80.0, 80.0 / 85.0);
        when(progress.findByUserId(5L)).thenReturn(List.of(userChest));
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(cohort);
        when(progress.findByUserIdsWithUsers(cohortIds)).thenReturn(List.of(userChest, peerChest));
        when(workoutSets.bestMuscleLiftsSince(eq(cohortIds), any()))
                .thenReturn(List.<Object[]>of(new Object[]{5L, MuscleGroup.CHEST, 90.0},
                        new Object[]{6L, MuscleGroup.CHEST, 60.0}));

        var profile = ranks.rankProfile(user);
        var chest = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.CHEST).findFirst().orElseThrow();

        assertThat(chest.percentile()).isEqualTo(50.0);
        assertThat(chest.rankName()).isEqualTo("Bronce");
        assertThat(chest.rankSublevel()).isEqualTo("II");
        assertThat(chest.cohortSize()).isEqualTo(2);
        assertThat(profile.overall().status()).isEqualTo("AVAILABLE");
        assertThat(profile.overall().cohortSize()).isEqualTo(10);
        assertThat(profile.overall().percentile()).isEqualTo(50.0);
    }

    @Test
    void calculatesFriendOverallRanksUsingOneCohortAndBatchedWorkoutQueries() {
        User first = rankedUser(5L, 80.0);
        User second = rankedUser(6L, 85.0);
        List<User> cohort = List.of(first, second);
        List<Long> cohortIds = List.of(5L, 6L);
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(cohort);
        when(progress.findByUserIdsWithUsers(cohortIds)).thenReturn(List.of());
        when(workoutSets.bestMuscleLiftsByUsers(cohortIds))
                .thenReturn(List.<Object[]>of(new Object[]{5L, MuscleGroup.CHEST, 100.0},
                        new Object[]{6L, MuscleGroup.CHEST, 80.0}));
        when(workoutSets.bestMuscleLiftsSince(eq(cohortIds), any())).thenReturn(List.of());
        when(workoutSets.bestEstimatedLiftsByUsers(cohortIds)).thenReturn(List.of());

        Map<Long, RankService.OverallRank> result = ranks.overallRanks(cohort);

        assertThat(result.get(5L).status()).isEqualTo("AVAILABLE");
        assertThat(result.get(5L).percentile()).isEqualTo(50.0);
        assertThat(result.get(6L).status()).isEqualTo("AVAILABLE");
        assertThat(result.get(6L).percentile()).isEqualTo(0.0);
        verify(users, times(1)).findRankCohort(StrengthReferenceSex.M, 80.0, 90.0);
        verify(progress, times(1)).findByUserIdsWithUsers(cohortIds);
        verify(workoutSets, times(1)).bestMuscleLiftsByUsers(cohortIds);
        verify(workoutSets, times(1)).bestMuscleLiftsSince(eq(cohortIds), any());
        verify(workoutSets, times(1)).bestEstimatedLiftsByUsers(cohortIds);
    }

    @Test
    void assignsGlutePercentileFromExerciseRecordsWithARealTwoPersonCohort() {
        User user = rankedUser(5L, 80.0);
        User peer = rankedUser(6L, 85.0);
        MuscleProgress userGlutes = muscleProgress(user, MuscleGroup.GLUTES, 100.0, 1.25);
        MuscleProgress peerGlutes = muscleProgress(peer, MuscleGroup.GLUTES, 68.0, 0.8);
        List<User> cohort = List.of(user, peer);
        List<Long> cohortIds = cohort.stream().map(User::getId).toList();
        when(progress.findByUserId(5L)).thenReturn(List.of(userGlutes));
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(cohort);
        when(progress.findByUserIdsWithUsers(cohortIds)).thenReturn(List.of(userGlutes, peerGlutes));
        when(workoutSets.bestMuscleLiftsSince(eq(cohortIds), any()))
                .thenReturn(List.<Object[]>of(new Object[]{5L, MuscleGroup.GLUTES, 100.0},
                        new Object[]{6L, MuscleGroup.GLUTES, 68.0}));

        var profile = ranks.rankProfile(user);
        var glutes = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.GLUTES)
                .findFirst().orElseThrow();

        assertThat(glutes.percentile()).isEqualTo(50.0);
        assertThat(glutes.rankName()).isEqualTo("Bronce");
        assertThat(glutes.rankSublevel()).isEqualTo("II");
        assertThat(glutes.cohortSize()).isEqualTo(2);
        assertThat(profile.overall().status()).isEqualTo("AVAILABLE");
    }

    @Test
    void requiresTwoPeopleWithActualScoresForEveryMuscleLocalCohort() {
        User user = rankedUser(5L, 80.0);
        User onlyOtherUser = rankedUser(6L, 85.0);
        List<User> cohort = List.of(user, onlyOtherUser);
        List<Long> cohortIds = cohort.stream().map(User::getId).toList();
        when(progress.findByUserId(5L)).thenReturn(List.of());
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(cohort);
        when(progress.findByUserIdsWithUsers(cohortIds)).thenReturn(List.of());
        when(workoutSets.bestMuscleLiftsSince(eq(cohortIds), any()))
                .thenReturn(List.<Object[]>of(
                        new Object[]{5L, MuscleGroup.CHEST, 100.0},
                        new Object[]{6L, MuscleGroup.GLUTES, 80.0}));

        var profile = ranks.rankProfile(user);
        var chest = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.CHEST)
                .findFirst().orElseThrow();
        var glutes = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.GLUTES)
                .findFirst().orElseThrow();

        assertThat(chest.percentile()).isNull();
        assertThat(chest.cohortSize()).isEqualTo(0);
        assertThat(chest.comparisonSource()).isEqualTo("NONE");
        assertThat(glutes.percentile()).isNull();
        assertThat(glutes.cohortSize()).isEqualTo(0);
        assertThat(glutes.comparisonSource()).isEqualTo("NONE");
    }

    @Test
    void appliesTheDeadliftStandardToItsCatalogPrimaryMuscleGlutes() {
        User user = rankedUser(5L, 80.0);
        user.setBirthYear(1990);
        when(progress.findByUserId(5L)).thenReturn(List.of());
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(List.of(user));
        when(workoutSets.bestEstimatedLiftsByUserId(5L))
                .thenReturn(List.<Object[]>of(new Object[]{LiftKey.DEADLIFT, 180.0}));
        when(strengthStandards.find(StrengthReferenceSex.M, 1990, 80.0, LiftKey.DEADLIFT,
                LocalDate.of(2026, 1, 1)))
                .thenReturn(Optional.of(new StrengthStandards.Benchmark(List.of(80.0, 100.0, 120.0, 140.0),
                        500, "18-39", 80)));

        var profile = ranks.rankProfile(user);
        var glutes = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.GLUTES)
                .findFirst().orElseThrow();

        assertThat(glutes.percentile()).isEqualTo(95.0);
        assertThat(glutes.rankName()).isEqualTo("Esmeralda");
        assertThat(glutes.comparisonSource()).isEqualTo("OPENPOWERLIFTING");
    }

    @Test
    void ratesA200KgBenchPressWithRealStandardsWhenTheLocalCohortIsTooSmall() {
        User user = rankedUser(5L, 80.0);
        user.setBirthYear(1990);
        MuscleProgress chestProgress = muscleProgress(user, MuscleGroup.CHEST, 200.0, 2.5);
        when(progress.findByUserId(5L)).thenReturn(List.of(chestProgress));
        when(users.findRankCohort(StrengthReferenceSex.M, 80.0, 90.0)).thenReturn(List.of(user));
        when(workoutSets.bestEstimatedLiftsByUserId(5L))
                .thenReturn(List.<Object[]>of(new Object[]{LiftKey.BENCH, 200.0}));
        when(strengthStandards.category(StrengthReferenceSex.M, 1990, 80.0, LocalDate.of(2026, 1, 1)))
                .thenReturn(Optional.of("Masculino · 18-39 años · 80–89 kg"));
        when(strengthStandards.find(StrengthReferenceSex.M, 1990, 80.0, LiftKey.BENCH,
                LocalDate.of(2026, 1, 1)))
                .thenReturn(Optional.of(new StrengthStandards.Benchmark(List.of(80.0, 100.0, 120.0, 140.0),
                        500, "18-39", 80)));

        var profile = ranks.rankProfile(user);
        var chest = profile.muscles().stream().filter(rank -> rank.muscle() == MuscleGroup.CHEST).findFirst().orElseThrow();

        assertThat(profile.overall().status()).isEqualTo("NO_COHORT");
        assertThat(profile.overall().category()).isEqualTo("Masculino · 18-39 años · 80–89 kg");
        assertThat(chest.rankName()).isEqualTo("Esmeralda");
        assertThat(chest.rankSublevel()).isEqualTo("I");
        assertThat(chest.comparisonSource()).isEqualTo("OPENPOWERLIFTING");
        assertThat(chest.percentile()).isEqualTo(95.0);

        assertThat(ranks.strengthLifts(user).getFirst().levelName()).isEqualTo("Élite · P95+");
    }

    private User rankedUser(Long id, double weightKg) {
        User user = new User();
        user.setId(id);
        user.setWeightKg(weightKg);
        user.setStrengthReferenceSex(StrengthReferenceSex.M);
        return user;
    }

    private MuscleProgress muscleProgress(User user, MuscleGroup muscle, double bestOneRm, double relativeStrength) {
        MuscleProgress progress = new MuscleProgress(user, muscle);
        progress.setBestOneRm(bestOneRm);
        progress.setBestRelativeStrength(relativeStrength);
        return progress;
    }
}
