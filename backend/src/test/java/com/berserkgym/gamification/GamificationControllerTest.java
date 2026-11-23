package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ApiException;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.Friendship;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.user.Role;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class GamificationControllerTest {

    @Mock RankService ranks;
    @Mock StreakService streaks;
    @Mock MedalService medals;
    @Mock UserRepository users;
    @Mock FriendshipRepository friendships;
    @Mock Clock clock;

    private GamificationController controller;

    @BeforeEach
    void setUp() {
        controller = new GamificationController(ranks, streaks, medals, users, friendships, clock);
    }

    @Test
    void rejectsRankComparisonForNonFriends() {
        when(friendships.between(1L, 2L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> controller.compareWithFriend(new AuthUser(1L, Role.USER), 2L))
                .isInstanceOf(ApiException.class);

        verifyNoInteractions(users, ranks);
    }

    @Test
    void rejectsRankComparisonForPendingFriendRequests() {
        when(friendships.between(1L, 2L)).thenReturn(Optional.of(new Friendship()));

        assertThatThrownBy(() -> controller.compareWithFriend(new AuthUser(1L, Role.USER), 2L))
                .isInstanceOf(ApiException.class);

        verifyNoInteractions(users, ranks);
    }
}
