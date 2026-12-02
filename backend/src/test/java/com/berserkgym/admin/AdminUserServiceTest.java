package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.access.AccessLog;
import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.auth.RefreshTokenRepository;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.routine.TrainingPlanRepository;
import com.berserkgym.subscription.PaymentRepository;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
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
    void directoryKeepsSearchPagedWhenNormalizedDatabaseSearchHasNoResults() {
        UserRepository users = mock(UserRepository.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        when(users.findAll(org.mockito.ArgumentMatchers.<Specification<User>>any(), any(Pageable.class)))
                .thenReturn(Page.empty(Pageable.unpaged()));
        AdminUserService service = new AdminUserService(users, subscriptions, mock(PaymentRepository.class),
                mock(AccessLogRepository.class), mock(TrainingPlanRepository.class), mock(WorkoutSessionRepository.class),
                mock(StreakService.class), mock(NotificationService.class), mock(RefreshTokenRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));

        var result = service.list(AdminUserService.StatusFilter.ALL, "José Pérez", 0, 20,
                AdminUserService.DirectoryScope.MEMBERS);

        assertThat(result.items()).isEmpty();
        verify(users, never()).findAll(org.mockito.ArgumentMatchers.<Specification<User>>any(), any(Sort.class));
    }

    @Test
    void detailIncludesRecentGrantedVisitsNewestFirst() {
        UserRepository users = mock(UserRepository.class);
        User user = new User();
        user.setId(7L);
        user.setRole(Role.USER);
        user.setFullName("Atleta");
        user.setNickname("atleta");
        when(users.findById(7L)).thenReturn(Optional.of(user));

        AccessLog newest = accessLog(12L, Instant.parse("2026-11-23T12:00:00Z"));
        AccessLog older = accessLog(11L, Instant.parse("2026-11-21T12:00:00Z"));
        AccessLogRepository accessLogs = mock(AccessLogRepository.class);
        when(accessLogs.findTop10ByUserIdAndGrantedTrueOrderByScannedAtDesc(7L))
                .thenReturn(List.of(newest, older));

        SubscriptionService subscriptions = mock(SubscriptionService.class);
        when(subscriptions.view(user)).thenReturn(new SubscriptionService.SubscriptionView(
                com.berserkgym.subscription.SubscriptionStatus.ACTIVE, "Mensual", null, null,
                LocalDate.of(2026, 12, 1), 8L, null));
        var streaks = mock(StreakService.class);
        when(streaks.view(7L)).thenReturn(new StreakService.StreakView(0, 0, null, false, 1, false, null, false));
        AdminUserService service = new AdminUserService(users, subscriptions, mock(PaymentRepository.class),
                accessLogs, mock(TrainingPlanRepository.class), mock(WorkoutSessionRepository.class), streaks,
                mock(NotificationService.class), mock(RefreshTokenRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));

        var detail = service.detail(7L);

        assertThat(detail.lastAccessAt()).isEqualTo(newest.getScannedAt());
        assertThat(detail.accessHistory()).extracting(AdminUserService.AccessVisit::visitedAt)
                .containsExactly(newest.getScannedAt(), older.getScannedAt());
    }

    private static AccessLog accessLog(Long id, Instant scannedAt) {
        AccessLog log = new AccessLog();
        log.setId(id);
        log.setScannedAt(scannedAt);
        log.setGranted(true);
        log.setMethod(AccessLog.Method.QR);
        log.setCheckpoint("Entrada principal");
        return log;
    }

    private static AdminUserService service(UserRepository users) {
        return new AdminUserService(users, mock(SubscriptionService.class), mock(PaymentRepository.class),
                mock(AccessLogRepository.class), mock(TrainingPlanRepository.class), mock(WorkoutSessionRepository.class),
                mock(StreakService.class), mock(NotificationService.class), mock(RefreshTokenRepository.class),
                Clock.fixed(Instant.parse("2026-11-23T12:00:00Z"), ZoneOffset.UTC));
    }
}
