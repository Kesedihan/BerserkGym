package com.berserkgym.subscription;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.berserkgym.admin.MotivationalMessageService;
import com.berserkgym.common.AppProperties;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.user.User;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class SubscriptionRenewalTest {

    @Test
    void previewsRegularAndCustomRenewalsWithoutPersistingPayments() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        MembershipPricing rates = new MembershipPricing();
        rates.setDailyFee(new BigDecimal("4000"));
        rates.setDailyPlanName("Día · Acceso total");
        PaymentRepository payments = mock(PaymentRepository.class);
        MembershipPricingRepository pricing = mock(MembershipPricingRepository.class);
        when(pricing.findById(1L)).thenReturn(Optional.of(rates));
        SubscriptionService service = new SubscriptionService(
                new AppProperties("UTC", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
                payments, mock(NotificationService.class), pricing, mock(MotivationalMessageService.class), clock);
        User user = new User();
        user.setPlanExpiresAt(LocalDate.of(2026, 3, 15));

        var regular = service.previewRenewal(user, MembershipTerm.DAY);
        var custom = service.previewCustom(user, "Plan estudiante", new BigDecimal("25000"), 10);

        assertThat(regular.planName()).isEqualTo("Día · Acceso total");
        assertThat(regular.fee()).isEqualByComparingTo("4000");
        assertThat(regular.periodStart()).isEqualTo(LocalDate.of(2026, 3, 16));
        assertThat(regular.newExpiry()).isEqualTo(LocalDate.of(2026, 3, 16));
        assertThat(custom.planName()).isEqualTo("Plan estudiante");
        assertThat(custom.fee()).isEqualByComparingTo("25000");
        assertThat(custom.durationDays()).isEqualTo(10);
        assertThat(custom.newExpiry()).isEqualTo(LocalDate.of(2026, 3, 25));
        verifyNoInteractions(payments);
    }

    @Test
    void dailyRenewalKeepsThePaidTermNameAndFeeInsteadOfMonthlyValues() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        MembershipPricing rates = new MembershipPricing();
        rates.setDailyFee(new BigDecimal("4000"));
        rates.setWeeklyFee(new BigDecimal("15000"));
        rates.setFortnightlyFee(new BigDecimal("30000"));
        rates.setMonthlyFee(new BigDecimal("50000"));
        rates.setDailyPlanName("Día · Acceso total");
        rates.setWeeklyPlanName("Semana · Acceso total");
        rates.setFortnightlyPlanName("Quincena · Acceso total");
        rates.setMonthlyPlanName("Mensual · Acceso total");

        PaymentRepository payments = mock(PaymentRepository.class);
        when(payments.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment payment = invocation.getArgument(0);
            payment.setId(41L);
            return payment;
        });
        MembershipPricingRepository pricing = mock(MembershipPricingRepository.class);
        when(pricing.findById(1L)).thenReturn(Optional.of(rates));
        SubscriptionService service = new SubscriptionService(
                new AppProperties("UTC", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
                payments, mock(NotificationService.class), pricing, mock(MotivationalMessageService.class),
                clock);

        User user = new User();
        user.setId(7L);
        user.setPlanExpiresAt(LocalDate.of(2026, 3, 9));
        User admin = new User();
        admin.setId(1L);

        Payment payment = service.renew(user, MembershipTerm.DAY, PaymentMethod.CASH, admin);

        assertThat(payment.getTerm()).isEqualTo(MembershipTerm.DAY);
        assertThat(payment.getAmount()).isEqualByComparingTo("4000");
        assertThat(user.getMembershipTerm()).isEqualTo(MembershipTerm.DAY);
        assertThat(user.getMonthlyFee()).isEqualByComparingTo("4000");
        assertThat(user.getPlanName()).isEqualTo("Día · Acceso total");
        assertThat(user.getPlanExpiresAt()).isEqualTo(LocalDate.of(2026, 3, 10));
    }

    @Test
    void customPlanKeepsItsNamePriceAndExactDurationAfterCurrentExpiry() {
        Clock clock = Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC);
        PaymentRepository payments = mock(PaymentRepository.class);
        when(payments.save(any(Payment.class))).thenAnswer(invocation -> {
            Payment payment = invocation.getArgument(0);
            payment.setId(42L);
            return payment;
        });
        SubscriptionService service = new SubscriptionService(
                new AppProperties("UTC", null, null, null,
                        new AppProperties.Subscription(5, new BigDecimal("50000"), "Mensual"), null, null),
                payments, mock(NotificationService.class), mock(MembershipPricingRepository.class),
                mock(MotivationalMessageService.class), clock);
        User user = new User();
        user.setId(7L);
        user.setPlanExpiresAt(LocalDate.of(2026, 3, 15));
        User admin = new User();
        admin.setId(1L);

        Payment payment = service.renewCustom(user, "Plan estudiante", new BigDecimal("25000"), 10,
                PaymentMethod.CASH, admin);

        assertThat(payment.getTerm()).isEqualTo(MembershipTerm.CUSTOM);
        assertThat(payment.getAmount()).isEqualByComparingTo("25000");
        assertThat(payment.getPeriodStart()).isEqualTo(LocalDate.of(2026, 3, 16));
        assertThat(payment.getPeriodEnd()).isEqualTo(LocalDate.of(2026, 3, 25));
        assertThat(user.getPlanName()).isEqualTo("Plan estudiante");
        assertThat(user.getMembershipTerm()).isEqualTo(MembershipTerm.CUSTOM);
        assertThat(user.getMonthlyFee()).isEqualByComparingTo("25000");
        assertThat(user.getPlanExpiresAt()).isEqualTo(LocalDate.of(2026, 3, 25));
    }
}
