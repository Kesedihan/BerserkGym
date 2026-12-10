package com.berserkgym.gamification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.security.AuthUser;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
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
    @Mock Clock clock;

    private GamificationController controller;

    @BeforeEach
    void setUp() {
        controller = new GamificationController(ranks, streaks, medals, users, clock);
    }

    @Test
    void servesOnlyPersonalMuscleRanks() {
        User user = new User();
        user.setId(1L);
        when(users.findById(1L)).thenReturn(Optional.of(user));
        when(ranks.ranks(user)).thenReturn(java.util.List.of());
        when(medals.medals(1L, java.util.List.of())).thenReturn(java.util.List.of());

        var result = controller.ranks(new AuthUser(1L, Role.USER));

        assertThat(result.muscles()).isEmpty();
        verify(ranks).ranks(user);
        verify(ranks, never()).rankProfile(any());
        verify(ranks, never()).strengthLifts(any());
    }
}
