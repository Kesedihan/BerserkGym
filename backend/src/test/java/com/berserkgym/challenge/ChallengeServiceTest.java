package com.berserkgym.challenge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.challenge.Challenge.ChallengeVisibility;
import com.berserkgym.challenge.ChallengeDtos.ChallengeDto;
import com.berserkgym.challenge.ChallengeDtos.ParticipantDto;
import com.berserkgym.challenge.ChallengeDtos.CreateChallengeRequest;
import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.gamification.XpService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.user.Role;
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
import org.junit.jupiter.api.Test;

class ChallengeServiceTest {

    @Test
    void requiresAnExerciseForOneRmChallenges() {
        ChallengeService service = service(mock(ChallengeParticipantRepository.class));
        LocalDate today = LocalDate.now(Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));
        CreateChallengeRequest request = new CreateChallengeRequest("Press banca", null, GoalType.ONE_RM, null,
                today, today.plusDays(7), ChallengeVisibility.PUBLIC, null, null, null);

        assertThatThrownBy(() -> service.create(new AuthUser(1L, Role.USER), request))
                .isInstanceOf(com.berserkgym.common.ApiException.class)
                .hasMessageContaining("Elige un ejercicio del catálogo");
    }

    @Test
    void allowsAnyCatalogExerciseForOneRmChallenges() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        UserRepository users = mock(UserRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        ChallengeService service = new ChallengeService(
                challenges, participants, exercises, users, mock(FriendshipRepository.class),
                mock(XpService.class), mock(NotificationService.class), mock(WorkoutSetRepository.class), clock);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(1L);
        creator.setFullName("Atleta");
        creator.setNickname("atleta");
        Exercise exercise = new Exercise();
        exercise.setId(99L);
        exercise.setName("Curl de bíceps");
        when(users.findById(1L)).thenReturn(Optional.of(creator));
        when(exercises.findById(99L)).thenReturn(Optional.of(exercise));
        when(challenges.save(any(Challenge.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CreateChallengeRequest request = new CreateChallengeRequest("Reto de curl", null, GoalType.ONE_RM, null,
                today, today.plusDays(7), ChallengeVisibility.PUBLIC, 99L, null, null);

        ChallengeDto result = service.create(new AuthUser(1L, Role.USER), request);

        assertThat(result.exerciseId()).isEqualTo(99L);
        assertThat(result.targetValue()).isNull();
    }

    @Test
    void trainerCreatesAnOfficialChallengeVisibleToEveryoneWithoutJoiningIt() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        UserRepository users = mock(UserRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), users, mock(FriendshipRepository.class),
                mock(XpService.class), mock(NotificationService.class), mock(WorkoutSetRepository.class), clock);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(5L);
        creator.setFullName("Entrenador");
        creator.setNickname("coach");
        when(users.findById(5L)).thenReturn(Optional.of(creator));
        when(challenges.save(any(Challenge.class))).thenAnswer(invocation -> invocation.getArgument(0));
        CreateChallengeRequest request = new CreateChallengeRequest("Reto del equipo", null, GoalType.VOLUME_KG, 1000.0,
                today, today.plusDays(7), ChallengeVisibility.PUBLIC, null, null, null);

        ChallengeDto created = service.create(new AuthUser(5L, Role.TRAINER), request);

        assertThat(created.official()).isTrue();
        assertThat(created.xpReward()).isEqualTo(200);
        org.mockito.Mockito.verifyNoInteractions(participants);
    }

    @Test
    void tracksTheBestRecordedWeightWithoutCompletingAgainstAFixedTarget() {
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        ChallengeService service = service(participants);
        LocalDate day = LocalDate.of(2026, 11, 23);
        User user = new User();
        user.setId(7L);
        Exercise exercise = new Exercise();
        exercise.setId(42L);
        exercise.setName("Curl de bíceps");
        Challenge challenge = new Challenge();
        challenge.setGoalType(GoalType.ONE_RM);
        challenge.setExercise(exercise);
        challenge.setTargetValue(null);
        ChallengeParticipant participant = new ChallengeParticipant();
        participant.setChallenge(challenge);
        when(participants.findOpenForUserOn(7L, day)).thenReturn(List.of(participant));

        List<String> completed = service.onWorkout(user, day, 0, Map.of(42L, 100.0), true, 1);

        assertThat(participant.getProgress()).isEqualTo(100.0);
        assertThat(participant.isCompleted()).isFalse();
        assertThat(completed).isEmpty();
    }

    @Test
    void showsTheUsersExistingExerciseRecordBeforeJoiningOneRmChallenge() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        WorkoutSetRepository workoutSets = mock(WorkoutSetRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        ChallengeService service = new ChallengeService(
                challenges, participants, exercises, mock(UserRepository.class), friendships,
                mock(XpService.class), mock(NotificationService.class), workoutSets, clock);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Exercise exercise = new Exercise();
        exercise.setId(99L);
        exercise.setName("Peso muerto con barra");
        Challenge challenge = new Challenge();
        challenge.setId(12L);
        challenge.setName("Reto de peso muerto");
        challenge.setGoalType(GoalType.ONE_RM);
        challenge.setExercise(exercise);
        challenge.setStartDate(today);
        challenge.setEndDate(today.plusDays(7));
        challenge.setVisibility(ChallengeVisibility.PUBLIC);
        challenge.setCreator(creator);
        when(friendships.friendIds(7L)).thenReturn(List.of());
        when(challenges.findNotFinished(today)).thenReturn(List.of(challenge));
        when(participants.findMine(7L, List.of(12L))).thenReturn(List.of());
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());
        when(workoutSets.maxWeightsByExercises(7L, List.of(99L)))
                .thenReturn(List.<Object[]>of(new Object[] {99L, 140.0}));

        List<ChallengeDto> result = service.list(new AuthUser(7L, Role.USER),
                ChallengeService.Scope.COMMUNITY, ChallengeService.Status.ACTIVE);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).progressValue()).isEqualTo(140.0);
        assertThat(result.get(0).joined()).isFalse();
    }

    @Test
    void calculatesJoinedChallengePositionsInOneBatch() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        User athlete = new User();
        athlete.setId(7L);
        athlete.setFullName("Atleta");
        athlete.setNickname("atleta");
        Challenge challenge = new Challenge();
        challenge.setId(12L);
        challenge.setName("Reto");
        challenge.setGoalType(GoalType.VOLUME_KG);
        challenge.setTargetValue(1000.0);
        challenge.setStartDate(today);
        challenge.setEndDate(today.plusDays(7));
        challenge.setVisibility(ChallengeVisibility.PUBLIC);
        challenge.setCreator(creator);
        ChallengeParticipant mine = new ChallengeParticipant(challenge, athlete, clock.instant());
        mine.setProgress(100.0);
        when(friendships.friendIds(7L)).thenReturn(List.of());
        when(challenges.findNotFinished(today)).thenReturn(List.of(challenge));
        when(participants.findMine(7L, List.of(12L))).thenReturn(List.of(mine));
        when(participants.statsFor(List.of(12L)))
                .thenReturn(List.<Object[]>of(new Object[] {12L, 3L, 300.0}));
        when(participants.positionsForUser(7L, List.of(12L)))
                .thenReturn(List.<Object[]>of(new Object[] {12L, 2L}));
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), mock(UserRepository.class), friendships,
                mock(XpService.class), mock(NotificationService.class), mock(WorkoutSetRepository.class), clock);

        List<ChallengeDto> result = service.list(new AuthUser(7L, Role.USER),
                ChallengeService.Scope.ALL, ChallengeService.Status.ACTIVE);

        assertThat(result).hasSize(1);
        assertThat(result.getFirst().myRank()).isEqualTo(3L);
        verify(participants).positionsForUser(eq(7L), eq(List.of(12L)));
        verify(participants, never()).countBefore(anyLong(), anyDouble(), any(), any());
    }

    @Test
    void participantHistoryIncludesOnlyFinishedChallengesTheUserJoined() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        LocalDate today = LocalDate.now(clock);
        User user = new User();
        user.setId(7L);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Challenge participated = challenge(12L, creator, today.minusDays(8), today.minusDays(1));
        participated.setVisibility(ChallengeVisibility.FRIENDS);
        Challenge createdButNotJoined = challenge(13L, user, today.minusDays(8), today.minusDays(1));
        ChallengeParticipant participation = new ChallengeParticipant(participated, user, clock.instant());
        participation.setProgress(800.0);
        when(challenges.findFinished(today)).thenReturn(List.of(participated, createdButNotJoined));
        when(challenges.findByIdForPlacementReward(12L)).thenReturn(Optional.of(participated));
        when(challenges.findByIdForPlacementReward(13L)).thenReturn(Optional.of(createdButNotJoined));
        when(participants.findMine(7L, List.of(12L, 13L))).thenReturn(List.of(participation));
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());
        when(participants.positionsForUser(7L, List.of(12L)))
                .thenReturn(List.<Object[]>of(new Object[] {12L, 0L}));
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), mock(UserRepository.class),
                mock(FriendshipRepository.class), mock(XpService.class), mock(NotificationService.class),
                mock(WorkoutSetRepository.class), clock);

        List<ChallengeDto> history = service.list(new AuthUser(7L, Role.USER),
                ChallengeService.Scope.PARTICIPATED, ChallengeService.Status.FINISHED);

        assertThat(history).extracting(ChallengeDto::id).containsExactly(12L);
        assertThat(history.getFirst().joined()).isTrue();
        assertThat(history.getFirst().status()).isEqualTo("FINISHED");
        verify(participants).findMine(7L, List.of(12L, 13L));
        verify(participants).statsFor(List.of(12L));
    }

    @Test
    void participantCanOpenPrivateChallengeHistoryAfterFriendshipEnds() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        LocalDate today = LocalDate.now(clock);
        User user = new User();
        user.setId(7L);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Challenge challenge = challenge(12L, creator, today.minusDays(8), today.minusDays(1));
        challenge.setVisibility(ChallengeVisibility.FRIENDS);
        ChallengeParticipant mine = new ChallengeParticipant(challenge, user, clock.instant());
        when(challenges.findById(12L)).thenReturn(Optional.of(challenge));
        when(challenges.findByIdForPlacementReward(12L)).thenReturn(Optional.of(challenge));
        when(participants.findByChallengeIdAndUserId(12L, 7L)).thenReturn(Optional.of(mine));
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());
        when(participants.ranking(eq(12L), any())).thenReturn(List.of());
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), mock(UserRepository.class),
                mock(FriendshipRepository.class), mock(XpService.class), mock(NotificationService.class),
                mock(WorkoutSetRepository.class), clock);

        ChallengeDto history = service.detail(new AuthUser(7L, Role.USER), 12L).challenge();

        assertThat(history.id()).isEqualTo(12L);
        assertThat(history.status()).isEqualTo("FINISHED");
    }

    @Test
    void oneRmHistoryUsesTheUsersFinalChallengeProgressNotLaterPersonalRecords() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        WorkoutSetRepository workoutSets = mock(WorkoutSetRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        LocalDate today = LocalDate.now(clock);
        User user = new User();
        user.setId(7L);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Exercise exercise = new Exercise();
        exercise.setId(99L);
        exercise.setName("Press de banca");
        Challenge challenge = challenge(12L, creator, today.minusDays(8), today.minusDays(1));
        challenge.setGoalType(GoalType.ONE_RM);
        challenge.setTargetValue(null);
        challenge.setExercise(exercise);
        ChallengeParticipant mine = new ChallengeParticipant(challenge, user, clock.instant());
        mine.setProgress(140.0);
        when(challenges.findFinished(today)).thenReturn(List.of(challenge));
        when(challenges.findByIdForPlacementReward(12L)).thenReturn(Optional.of(challenge));
        when(participants.findMine(7L, List.of(12L))).thenReturn(List.of(mine));
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());
        when(participants.positionsForUser(7L, List.of(12L)))
                .thenReturn(List.<Object[]>of(new Object[] {12L, 1L}));
        when(workoutSets.maxWeightsByExercises(7L, List.of(99L)))
                .thenReturn(List.<Object[]>of(new Object[] {99L, 180.0}));
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), mock(UserRepository.class),
                mock(FriendshipRepository.class), mock(XpService.class), mock(NotificationService.class),
                workoutSets, clock);

        ChallengeDto history = service.list(new AuthUser(7L, Role.USER),
                ChallengeService.Scope.PARTICIPATED, ChallengeService.Status.FINISHED).getFirst();

        assertThat(history.progressValue()).isEqualTo(140.0);
        assertThat(history.myProgress()).isEqualTo(140.0);
        assertThat(history.myRank()).isEqualTo(2L);
    }

    @Test
    void awardsFinalPlacementXpOnlyOnceAndReturnsCompleteStandings() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        XpService xp = mock(XpService.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Challenge challenge = challenge(12L, creator, today.minusDays(8), today.minusDays(1));
        challenge.setGoalType(GoalType.DAYS_TRAINED);
        List<ChallengeParticipant> finalRanking = new java.util.ArrayList<>();
        for (int i = 0; i < 5; i++) {
            User athlete = new User();
            athlete.setId((long) i + 1);
            athlete.setFullName("Atleta " + (i + 1));
            athlete.setNickname("atleta" + (i + 1));
            ChallengeParticipant participant = new ChallengeParticipant(challenge, athlete, clock.instant());
            participant.setProgress(100 - i * 10);
            participant.setCompleted(i != 4);
            finalRanking.add(participant);
        }
        when(challenges.findById(12L)).thenReturn(Optional.of(challenge));
        when(challenges.findByIdForPlacementReward(12L)).thenReturn(Optional.of(challenge));
        when(friendships.friendIds(1L)).thenReturn(List.of());
        when(participants.findByChallengeIdAndUserId(12L, 1L)).thenReturn(Optional.empty());
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());
        when(participants.ranking(eq(12L), any())).thenReturn(finalRanking);
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), mock(UserRepository.class),
                friendships, xp, mock(NotificationService.class),
                mock(WorkoutSetRepository.class), clock);

        var result = service.detail(new AuthUser(1L, Role.USER), 12L);
        service.detail(new AuthUser(1L, Role.USER), 12L);

        assertThat(result.ranking()).extracting(ParticipantDto::rank).containsExactly(1, 2, 3, 4, 5);
        assertThat(result.ranking()).extracting(ParticipantDto::placementXp).containsExactly(100, 75, 50, 25, 0);
        verify(xp).add(finalRanking.get(0).getUser(), 100);
        verify(xp).add(finalRanking.get(1).getUser(), 75);
        verify(xp).add(finalRanking.get(2).getUser(), 50);
        verify(xp).add(finalRanking.get(3).getUser(), 25);
        verify(xp, never()).add(finalRanking.get(4).getUser(), 0);
    }

    @Test
    void seedsExistingExerciseRecordWhenJoiningOneRmChallenge() {
        ChallengeRepository challenges = mock(ChallengeRepository.class);
        ChallengeParticipantRepository participants = mock(ChallengeParticipantRepository.class);
        UserRepository users = mock(UserRepository.class);
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        WorkoutSetRepository workoutSets = mock(WorkoutSetRepository.class);
        Clock clock = Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC);
        ChallengeService service = new ChallengeService(
                challenges, participants, mock(ExerciseRepository.class), users, friendships,
                mock(XpService.class), mock(NotificationService.class), workoutSets, clock);
        LocalDate today = LocalDate.now(clock);
        User creator = new User();
        creator.setId(8L);
        creator.setFullName("Creador");
        creator.setNickname("creador");
        Exercise exercise = new Exercise();
        exercise.setId(99L);
        exercise.setName("Peso muerto con barra");
        Challenge challenge = new Challenge();
        challenge.setId(12L);
        challenge.setName("Reto de peso muerto");
        challenge.setGoalType(GoalType.ONE_RM);
        challenge.setExercise(exercise);
        challenge.setStartDate(today);
        challenge.setEndDate(today.plusDays(7));
        challenge.setVisibility(ChallengeVisibility.PUBLIC);
        challenge.setCreator(creator);
        User joiningUser = new User();
        joiningUser.setId(7L);
        joiningUser.setFullName("Atleta");
        joiningUser.setNickname("atleta");
        List<ChallengeParticipant> savedParticipants = new java.util.ArrayList<>();
        when(challenges.findById(12L)).thenReturn(Optional.of(challenge));
        when(friendships.friendIds(7L)).thenReturn(List.of());
        when(participants.findByChallengeIdAndUserId(12L, 7L)).thenReturn(Optional.empty());
        when(users.getReferenceById(7L)).thenReturn(joiningUser);
        when(participants.save(any())).thenAnswer(invocation -> {
            ChallengeParticipant participant = invocation.getArgument(0);
            savedParticipants.add(participant);
            return participant;
        });
        when(workoutSets.maxWeight(7L, 99L)).thenReturn(140.0);
        when(participants.statsFor(List.of(12L))).thenReturn(List.of());

        ChallengeDto result = service.join(new AuthUser(7L, Role.USER), 12L);

        assertThat(result.progressValue()).isEqualTo(140.0);
        assertThat(result.joined()).isTrue();
        assertThat(savedParticipants.get(savedParticipants.size() - 1).getProgress()).isEqualTo(140.0);
    }

    private static ChallengeService service(ChallengeParticipantRepository participants) {
        return new ChallengeService(
                mock(ChallengeRepository.class),
                participants,
                mock(ExerciseRepository.class),
                mock(UserRepository.class),
                mock(FriendshipRepository.class),
                mock(XpService.class),
                mock(NotificationService.class),
                mock(WorkoutSetRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));
    }

    private static Challenge challenge(Long id, User creator, LocalDate start, LocalDate end) {
        Challenge challenge = new Challenge();
        challenge.setId(id);
        challenge.setName("Reto " + id);
        challenge.setGoalType(GoalType.VOLUME_KG);
        challenge.setTargetValue(1000.0);
        challenge.setStartDate(start);
        challenge.setEndDate(end);
        challenge.setVisibility(ChallengeVisibility.PUBLIC);
        challenge.setCreator(creator);
        return challenge;
    }
}
