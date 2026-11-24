package com.berserkgym.social;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.*;

import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import org.junit.jupiter.api.Test;

class SocialServiceTest {

    @Test
    void feedIncludesFollowedAthletesAndFriendsWithoutDuplicates() {
        FriendshipRepository friendships = mock(FriendshipRepository.class);
        FollowRepository follows = mock(FollowRepository.class);
        WorkoutSessionRepository sessions = mock(WorkoutSessionRepository.class);
        when(friendships.friendIds(1L)).thenReturn(List.of(2L));
        when(follows.followingIds(1L)).thenReturn(List.of(2L, 3L));
        when(sessions.findFeed(anyCollection(), any())).thenReturn(List.of());
        SocialService service = new SocialService(friendships, follows, mock(UserRepository.class), sessions,
                mock(RoutineRepository.class), mock(WorkoutLikeRepository.class), mock(WorkoutCommentRepository.class),
                mock(StreakService.class), mock(NotificationService.class), Clock.systemUTC());

        assertThat(service.feed(1L, 0, 20)).isEmpty();

        verify(sessions).findFeed(argThat(authors -> new ArrayList<>(authors).equals(List.of(2L, 3L, 1L))), any());
    }
}
