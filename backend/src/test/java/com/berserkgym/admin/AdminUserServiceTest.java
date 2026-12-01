package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.auth.RefreshTokenRepository;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.routine.TrainingPlanRepository;
import com.berserkgym.subscription.PaymentRepository;
import com.berserkgym.subscription.SubscriptionStatus;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

class AdminUserServiceTest {

    @Test
    void adminCanAssignAndRemoveTrainerRole() {
        UserRepository users = mock(UserRepository.class);
        User user = new User();
        user.setId(7L);
        user.setRole(Role.USER);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        when(users.findById(7L)).thenReturn(Optional.of(user));

        AdminUserService service = service(users);
        var assigned = service.updateRole(7L, Role.TRAINER);
        var removed = service.updateRole(7L, Role.USER);

        assertThat(assigned.user().role()).isEqualTo(Role.TRAINER);
        assertThat(removed.user().role()).isEqualTo(Role.USER);
    }

    @Test
    void roleAssignmentCannotGrantAdminRole() {
        AdminUserService service = service(mock(UserRepository.class));

        assertThatThrownBy(() -> service.updateRole(7L, Role.ADMIN))
                .isInstanceOf(com.berserkgym.common.ApiException.class)
                .hasMessageContaining("No se puede asignar ese rol");
    }

    @Test
    void receptionCanReceiveAthleteAccessOnlyAfterAdminEnablesIt() {
        UserRepository users = mock(UserRepository.class);
        User user = new User();
        user.setId(7L);
        user.setRole(Role.USER);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        when(users.findById(7L)).thenReturn(Optional.of(user));

        AdminUserService service = service(users);
        var reception = service.updateRole(7L, Role.RECEPTION);
        var enabled = service.updateAthleteAccess(7L, true);

        assertThat(reception.user().role()).isEqualTo(Role.RECEPTION);
        assertThat(reception.user().athleteAccess()).isFalse();
        assertThat(enabled.user().athleteAccess()).isTrue();
    }

    @Test
    void directoryFallsBackToTypoTolerantSearchWhenExactSearchHasNoResults() {
        UserRepository users = mock(UserRepository.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        User john = new User();
        john.setId(8L);
        john.setRole(Role.USER);
        john.setFullName("John Pérez");
        john.setNickname("John");
        john.setPhone("3001234567");
        when(users.findAll(org.mockito.ArgumentMatchers.<Specification<User>>any(), any(Pageable.class)))
                .thenReturn(Page.empty(Pageable.unpaged()));
        when(users.findAll(org.mockito.ArgumentMatchers.<Specification<User>>any(), any(Sort.class)))
                .thenReturn(List.of(john));
        when(subscriptions.status(john)).thenReturn(SubscriptionStatus.ACTIVE);
        AdminUserService service = new AdminUserService(users, subscriptions, mock(PaymentRepository.class),
                mock(AccessLogRepository.class), mock(TrainingPlanRepository.class), mock(WorkoutSessionRepository.class),
                mock(StreakService.class), mock(NotificationService.class), mock(RefreshTokenRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));

        var result = service.list(AdminUserService.StatusFilter.ALL, "jhon perez", 0, 20,
                AdminUserService.DirectoryScope.MEMBERS);

        assertThat(result.items()).extracting(row -> row.user().nickname()).containsExactly("John");
    }

    private static AdminUserService service(UserRepository users) {
        return new AdminUserService(users, mock(SubscriptionService.class), mock(PaymentRepository.class),
                mock(AccessLogRepository.class), mock(TrainingPlanRepository.class), mock(WorkoutSessionRepository.class),
                mock(StreakService.class), mock(NotificationService.class), mock(RefreshTokenRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));
    }
}
