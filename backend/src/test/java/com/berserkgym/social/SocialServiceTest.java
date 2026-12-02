package com.berserkgym.social;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

import com.berserkgym.gamification.RankService;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSession;
import com.berserkgym.workout.WorkoutSessionRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.junit.jupiter.api.Test;

class SocialServiceTest {

    @Test
    void friendsOverviewLoadsCurrentStreaksInOneBatch() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        StreakService streaks = mock(StreakService.class);
        RankService ranks = mock(RankService.class);
        User me = athlete(1L, "Yo");
        User friend = athlete(2L, "Amigo");
        Friendship friendship = new Friendship();
        friendship.setId(8L);
        friendship.setRequester(me);
        friendship.setAddressee(friend);
        friendship.setRespondedAt(Instant.parse("2026-01-01T10:00:00Z"));
        friendship.setStatus(Friendship.Status.ACCEPTED);
        when(friendships.acceptedOf(1L)).thenReturn(List.of(friendship));
        when(friendships.incoming(1L)).thenReturn(List.of());
        when(friendships.outgoing(1L)).thenReturn(List.of());
        when(streaks.currentStreaks(List.of(2L))).thenReturn(Map.of(2L, 5));
        RankService.OverallRank overallRank = new RankService.OverallRank(
                "Plata", "I", 70.0, 30.0, 25, 50, "AVAILABLE", "70-80 kg", "Open");
        when(ranks.overallRanks(List.of(friend))).thenReturn(Map.of(2L, overallRank));
        SocialService service = new SocialService(friendships, mock(FollowRepository.class), mock(UserRepository.class),
                mock(WorkoutSessionRepository.class), mock(WorkoutSetRepository.class), mock(RoutineRepository.class),
                mock(WorkoutLikeRepository.class), mock(WorkoutCommentRepository.class), streaks, ranks,
                mock(NotificationService.class), Clock.systemUTC());

        var result = service.overview(1L);

        assertThat(result.friends()).extracting(SocialDtos.FriendDto::currentStreak).containsExactly(5);
        assertThat(result.friends()).extracting(SocialDtos.FriendDto::overallRank).containsExactly(overallRank);
        verify(streaks).currentStreaks(List.of(2L));
        verify(streaks, never()).view(anyLong());
        verify(ranks).overallRanks(List.of(friend));
    }

    @Test
    void friendsConnectionsUseDatabasePagination() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        User me = athlete(1L, "Yo");
        User friend = athlete(2L, "Amigo");
        Friendship friendship = new Friendship();
        friendship.setRequester(me);
        friendship.setAddressee(friend);
        friendship.setStatus(Friendship.Status.ACCEPTED);
        PageRequest pageable = PageRequest.of(1, 1);
        when(friendships.acceptedPageOf(1L, pageable))
                .thenReturn(new PageImpl<>(List.of(friendship), pageable, 2));
        SocialService service = new SocialService(friendships, mock(FollowRepository.class), mock(UserRepository.class),
                mock(WorkoutSessionRepository.class), mock(WorkoutSetRepository.class), mock(RoutineRepository.class),
                mock(WorkoutLikeRepository.class), mock(WorkoutCommentRepository.class), mock(StreakService.class),
                mock(RankService.class), mock(NotificationService.class), Clock.systemUTC());

        var result = service.connections(1L, SocialService.ConnectionType.FRIENDS, 1, 1);

        assertThat(result).extracting(user -> user.id()).containsExactly(2L);
        verify(friendships).acceptedPageOf(1L, pageable);
        verify(friendships, never()).acceptedOf(1L);
    }

    @Test
    void athleteSearchFallsBackToTypoTolerantMatches() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        FollowRepository follows = mock(FollowRepository.class);
        UserRepository users = mock(UserRepository.class);
        User john = new User();
        john.setId(2L);
        john.setFullName("John Pérez");
        john.setNickname("John");
        when(friendships.allOf(1L)).thenReturn(List.of());
        when(users.searchAthletes(anyString(), eq(1L), any())).thenReturn(List.of());
        when(users.findEnabledAthletes()).thenReturn(List.of(john));
        SocialService service = new SocialService(friendships, follows, users, mock(WorkoutSessionRepository.class),
                mock(WorkoutSetRepository.class), mock(RoutineRepository.class), mock(WorkoutLikeRepository.class),
                mock(WorkoutCommentRepository.class), mock(StreakService.class), mock(RankService.class), mock(NotificationService.class),
                Clock.systemUTC());

        var result = service.search(1L, "jhon perez");

        assertThat(result).extracting(athlete -> athlete.user().nickname()).containsExactly("John");
    }

    @Test
    void feedIncludesFollowedAthletesAndFriendsWithoutDuplicates() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        FollowRepository follows = mock(FollowRepository.class);
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        when(friendships.friendIds(1L)).thenReturn(List.of(2L));
        when(follows.followingIds(1L)).thenReturn(List.of(2L, 3L));
        when(sessions.findFeed(anyCollection(), any())).thenReturn(List.of());
        SocialService service = new SocialService(friendships, follows, mock(UserRepository.class), sessions,
                mock(WorkoutSetRepository.class), mock(RoutineRepository.class), mock(WorkoutLikeRepository.class), mock(WorkoutCommentRepository.class),
                mock(StreakService.class), mock(RankService.class), mock(NotificationService.class), Clock.systemUTC());

        assertThat(service.feed(1L, 0, 20)).isEmpty();

        verify(sessions).findFeed(argThat(authors -> new ArrayList<>(authors).equals(List.of(2L, 3L, 1L))), any());
    }

    @Test
    void feedIncludesAuthorGlobalLevelTitle() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        FollowRepository follows = mock(FollowRepository.class);
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        WorkoutSetRepository sets = mock(WorkoutSetRepository.class);
        WorkoutLikeRepository likes = mock(WorkoutLikeRepository.class);
        WorkoutCommentRepository comments = mock(WorkoutCommentRepository.class);
        User author = new User();
        author.setId(2L);
        author.setFullName("Atleta Berserk");
        author.setNickname("Berserk");
        author.setXp(5_000);
        WorkoutSession workout = new WorkoutSession();
        workout.setId(10L);
        workout.setUser(author);
        workout.setTitle("Entrenamiento libre");
        workout.setFinishedAt(Instant.parse("2026-01-01T10:00:00Z"));
        WorkoutSetRepository.FeedExerciseSummary exercise = mock(WorkoutSetRepository.FeedExerciseSummary.class);
        when(exercise.getSessionId()).thenReturn(10L);
        when(exercise.getExerciseName()).thenReturn("Press banca");
        when(exercise.getMuscleGroup()).thenReturn(MuscleGroup.CHEST);
        when(exercise.getSetCount()).thenReturn(3L);
        when(exercise.getReps()).thenReturn(24L);
        when(exercise.getMaxWeightKg()).thenReturn(40.0);
        when(friendships.friendIds(1L)).thenReturn(List.of(2L));
        when(follows.followingIds(1L)).thenReturn(List.of());
        when(sessions.findFeed(anyCollection(), any())).thenReturn(List.of(workout));
        when(sets.feedExerciseSummary(anyCollection())).thenReturn(List.of(exercise));
        when(likes.countBySessionIds(anyCollection())).thenReturn(List.of());
        when(likes.likedByUser(anyLong(), anyCollection())).thenReturn(List.of());
        when(comments.findBySessions(anyCollection())).thenReturn(List.of());
        SocialService service = new SocialService(friendships, follows, mock(UserRepository.class), sessions,
                sets, mock(RoutineRepository.class), likes, comments, mock(StreakService.class),
                mock(RankService.class), mock(NotificationService.class), Clock.systemUTC());

        var feed = service.feed(1L, 0, 20);
        assertThat(feed).hasSize(1);
        assertThat(feed.get(0).authorLevel()).isEqualTo("Berserker");
        assertThat(feed.get(0).exercises()).containsExactly(
                new SocialDtos.FeedExercise("Press banca", 3, 24, 40.0, MuscleGroup.CHEST));
    }

    private static User athlete(Long id, String nickname) {
        User user = new User();
        user.setId(id);
        user.setFullName(nickname);
        user.setNickname(nickname);
        user.setRole(com.berserkgym.user.Role.USER);
        return user;
    }
}
