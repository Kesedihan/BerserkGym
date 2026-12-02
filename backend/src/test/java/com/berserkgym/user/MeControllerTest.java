package com.berserkgym.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.auth.AuthService;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.routine.RoutineService;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class MeControllerTest {

    @Test
    void allowsProfileUpdatesWhenOptionalStrengthReferenceIsNull() {
        UserRepository users = mock(UserRepository.class);
        User user = new User();
        user.setId(7L);
        user.setFullName("Nombre anterior");
        user.setNickname("atleta");
        user.setRole(Role.USER);
        when(users.findById(7L)).thenReturn(Optional.of(user));
        MeController controller = new MeController(users, mock(BodyWeightLogRepository.class),
                mock(SubscriptionService.class), mock(RoutineService.class), mock(StreakService.class),
                mock(WorkoutSessionRepository.class), mock(FriendshipRepository.class),
                mock(com.berserkgym.notification.NotificationRepository.class), mock(AuthService.class),
                Clock.system(ZoneOffset.UTC));

        var result = controller.update(new AuthUser(7L, Role.USER),
                new MeController.UpdateMeRequest("Nombre nuevo", null, null, null, null, null));

        assertThat(result.user().fullName()).isEqualTo("Nombre nuevo");
        assertThat(user.getBirthYear()).isNull();
        assertThat(user.getStrengthReferenceSex()).isNull();
    }
}
