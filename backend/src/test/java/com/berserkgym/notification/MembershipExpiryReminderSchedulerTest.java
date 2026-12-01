package com.berserkgym.notification;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;

import com.berserkgym.common.AppProperties;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.whatsapp.WhatsAppReminderTemplateService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class MembershipExpiryReminderSchedulerTest {

    @Test
    void notifiesMembersAndStaffOnlyFiveDaysBeforeAndOnlyOffersWhatsappForConsentedMembers() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-11T02:00:00Z"), ZoneOffset.UTC);
        UserRepository users = mock(UserRepository.class);
        NotificationService notifications = mock(NotificationService.class);
        MembershipExpiryReminderRepository dispatches = mock(MembershipExpiryReminderRepository.class);
        WhatsAppReminderTemplateService template = mock(WhatsAppReminderTemplateService.class);
        User admin = user(1L, Role.ADMIN, false, "Admin", "+573009876543");
        User reception = user(2L, Role.RECEPTION, false, "Recepción", "+573001112233");
        User optedIn = user(3L, Role.USER, true, "Ana", "+573001234567");
        optedIn.setPlanExpiresAt(LocalDate.of(2026, 3, 15));
        when(users.findByRoleInAndEnabledTrue(List.of(Role.ADMIN, Role.RECEPTION))).thenReturn(List.of(admin, reception));
        when(users.findByPlanExpiresAtAndEnabledTrue(LocalDate.of(2026, 3, 15))).thenReturn(List.of(optedIn));
        when(dispatches.claim(any(), any(), any())).thenReturn(true);
        when(notifications.notifyIfPushDelivered(eq(optedIn), eq(NotificationType.PAYMENT_REMINDER),
                any(), any())).thenReturn(PushDeliveryResult.sent(List.of()));
        when(template.render(optedIn, "tu plan vence el 15 de marzo")).thenReturn("Hola Ana, vence el 15 de marzo.");

        MembershipExpiryReminderScheduler scheduler = new MembershipExpiryReminderScheduler(
                users, notifications, dispatches, template, subscriptionService(notifications, clock), clock,
                new AppProperties("America/Bogota", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null));

        scheduler.sendDueReminders();

        verify(users).findByPlanExpiresAtAndEnabledTrue(LocalDate.of(2026, 3, 15));
        verify(users, times(0)).findByPlanExpiresAtAndEnabledTrue(LocalDate.of(2026, 3, 10));
        verify(notifications).notifyIfPushDelivered(eq(optedIn), eq(NotificationType.PAYMENT_REMINDER),
                eq("Tu membresía vence en 5 días"), contains("vence el 15 de marzo, en 5 días"));
        verify(notifications).notify(eq(admin), eq(NotificationType.MEMBERSHIP_EXPIRY_ALERT),
                eq("Plan vence en 5 días"), any(), eq(true), eq("https://wa.me/573001234567?text=Hola%20Ana%2C%20vence%20el%2015%20de%20marzo."));
        verify(notifications).notify(eq(reception), eq(NotificationType.MEMBERSHIP_EXPIRY_ALERT),
                eq("Plan vence en 5 días"), any(), eq(true), eq("https://wa.me/573001234567?text=Hola%20Ana%2C%20vence%20el%2015%20de%20marzo."));
        verify(dispatches).claim(eq(optedIn.getId()), eq(LocalDate.of(2026, 3, 15)), eq("FIVE_DAYS"));
    }

    @Test
    void skipsAlertsAlreadyClaimedByAnotherRun() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        UserRepository users = mock(UserRepository.class);
        NotificationService notifications = mock(NotificationService.class);
        MembershipExpiryReminderRepository dispatches = mock(MembershipExpiryReminderRepository.class);
        User admin = user(1L, Role.ADMIN, false, "Admin", "+573009876543");
        User member = user(3L, Role.USER, true, "Ana", "+573001234567");
        when(users.findByRoleInAndEnabledTrue(List.of(Role.ADMIN, Role.RECEPTION))).thenReturn(List.of(admin));
        member.setPlanExpiresAt(LocalDate.of(2026, 3, 15));
        when(users.findByPlanExpiresAtAndEnabledTrue(LocalDate.of(2026, 3, 15))).thenReturn(List.of(member));
        when(dispatches.claim(any(), any(), any())).thenReturn(false);

        MembershipExpiryReminderScheduler scheduler = new MembershipExpiryReminderScheduler(
                users, notifications, dispatches, mock(WhatsAppReminderTemplateService.class),
                subscriptionService(notifications, clock), clock,
                new AppProperties("America/Bogota", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null));

        scheduler.sendDueReminders();

        verifyNoInteractions(notifications);
    }

    @Test
    void stillNotifiesTheMemberFiveDaysBeforeWhenThereAreNoEnabledStaffAccounts() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        UserRepository users = mock(UserRepository.class);
        NotificationService notifications = mock(NotificationService.class);
        MembershipExpiryReminderRepository dispatches = mock(MembershipExpiryReminderRepository.class);
        User member = user(3L, Role.USER, false, "Ana", "+573001234567");
        member.setPlanExpiresAt(LocalDate.of(2026, 3, 15));
        when(users.findByRoleInAndEnabledTrue(List.of(Role.ADMIN, Role.RECEPTION))).thenReturn(List.of());
        when(users.findByPlanExpiresAtAndEnabledTrue(LocalDate.of(2026, 3, 15))).thenReturn(List.of(member));
        when(dispatches.claim(any(), any(), any())).thenReturn(true);
        when(notifications.notifyIfPushDelivered(eq(member), eq(NotificationType.PAYMENT_REMINDER),
                any(), any())).thenReturn(PushDeliveryResult.sent(List.of()));

        MembershipExpiryReminderScheduler scheduler = new MembershipExpiryReminderScheduler(
                users, notifications, dispatches, mock(WhatsAppReminderTemplateService.class),
                subscriptionService(notifications, clock), clock,
                new AppProperties("America/Bogota", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null));

        scheduler.sendDueReminders();

        verify(notifications).notifyIfPushDelivered(eq(member), eq(NotificationType.PAYMENT_REMINDER),
                eq("Tu membresía vence en 5 días"), any());
    }

    @Test
    void releasesSchedulerClaimWhenPushDeliveryIsNotReal() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        UserRepository users = mock(UserRepository.class);
        NotificationService notifications = mock(NotificationService.class);
        MembershipExpiryReminderRepository dispatches = mock(MembershipExpiryReminderRepository.class);
        User admin = user(1L, Role.ADMIN, false, "Admin", "+573009876543");
        User member = user(3L, Role.USER, false, "Ana", "+573001234567");
        LocalDate expiry = LocalDate.of(2026, 3, 15);
        member.setPlanExpiresAt(expiry);
        when(users.findByRoleInAndEnabledTrue(List.of(Role.ADMIN, Role.RECEPTION))).thenReturn(List.of(admin));
        when(users.findByPlanExpiresAtAndEnabledTrue(expiry)).thenReturn(List.of(member));
        when(dispatches.claim(member.getId(), expiry, "FIVE_DAYS")).thenReturn(true);
        when(notifications.notifyIfPushDelivered(eq(member), eq(NotificationType.PAYMENT_REMINDER),
                any(), any())).thenReturn(PushDeliveryResult.skippedUnconfigured());
        MembershipExpiryReminderScheduler scheduler = new MembershipExpiryReminderScheduler(
                users, notifications, dispatches, mock(WhatsAppReminderTemplateService.class),
                subscriptionService(notifications, clock), clock,
                new AppProperties("America/Bogota", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null));

        scheduler.sendDueReminders();

        verify(dispatches).release(member.getId(), expiry, "FIVE_DAYS");
        verify(notifications, times(0)).notify(eq(admin), any(), any(), any(), eq(true));
        verify(notifications, times(0)).notify(eq(admin), any(), any(), any(), eq(true), any());
    }

    private static SubscriptionService subscriptionService(NotificationService notifications, Clock clock) {
        return new SubscriptionService(
                new AppProperties("America/Bogota", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
                null, notifications, null, null, clock);
    }

    private static User user(Long id, Role role, boolean whatsappOptIn, String nickname, String phone) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setEnabled(true);
        user.setAthleteAccess(role != Role.RECEPTION);
        user.setWhatsappOptIn(whatsappOptIn);
        user.setNickname(nickname);
        user.setPhone(phone);
        return user;
    }
}
