package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ApiException;
import com.berserkgym.subscription.MembershipPricing;
import com.berserkgym.subscription.MembershipPricingRepository;
import com.berserkgym.subscription.MembershipTerm;
import com.berserkgym.subscription.PaymentMethod;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ManualMemberServiceTest {

    @Test
    void createsMemberAndPaymentWithoutCreatingAnAppAccount() {
        ManualMemberRepository members = mock(ManualMemberRepository.class);
        ManualPaymentRepository payments = mock(ManualPaymentRepository.class);
        MembershipPricingRepository pricing = mock(MembershipPricingRepository.class);
        UserRepository users = mock(UserRepository.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        User receptionist = staff(7L, Role.RECEPTION);
        when(users.findById(7L)).thenReturn(Optional.of(receptionist));
        when(users.existsByPhone(anyString())).thenReturn(false);
        when(members.existsByFullNameIgnoreCaseAndPhone("Ana Pérez", "+573001234567")).thenReturn(false);
        when(pricing.findById(1L)).thenReturn(Optional.of(pricing()));
        when(members.save(any(ManualMember.class))).thenAnswer(invocation -> {
            ManualMember member = invocation.getArgument(0);
            member.setId(41L);
            return member;
        });
        when(payments.save(any(ManualPayment.class))).thenAnswer(invocation -> {
            ManualPayment payment = invocation.getArgument(0);
            payment.setId(89L);
            return payment;
        });

        ManualMemberService service = service(members, payments, pricing, users, subscriptions);
        ManualMemberService.SaleResult result = service.create(new ManualMemberService.SaleInput(
                " Ana Pérez ", "300 123 4567", MembershipTerm.MONTH, null, null, null,
                PaymentMethod.CASH, SaleOrigin.WALK_IN), 7L);

        assertThat(result.member().id()).isEqualTo(41L);
        assertThat(result.member().fullName()).isEqualTo("Ana Pérez");
        assertThat(result.member().phone()).isEqualTo("+573001234567");
        assertThat(result.member().planName()).isEqualTo("Mensual");
        assertThat(result.member().expiresAt()).isEqualTo(LocalDate.of(2027, 1, 4));
        assertThat(result.payment().amount()).isEqualByComparingTo("100000");
        assertThat(result.payment().method()).isEqualTo(PaymentMethod.CASH);
        assertThat(result.payment().origin()).isEqualTo(SaleOrigin.WALK_IN);
        assertThat(result.payment().registeredBy()).isEqualTo("Recepción");
        assertThat(result.payment().reference()).contains("89");
        verify(users, never()).save(any(User.class));
    }

    @Test
    void renewsAnExistingManualMemberFromCurrentExpiryAndRejectsDuplicateCreation() {
        ManualMemberRepository members = mock(ManualMemberRepository.class);
        ManualPaymentRepository payments = mock(ManualPaymentRepository.class);
        MembershipPricingRepository pricing = mock(MembershipPricingRepository.class);
        UserRepository users = mock(UserRepository.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        ManualMember member = new ManualMember();
        member.setId(41L);
        member.setFullName("Ana Pérez");
        member.setPhone("+573001234567");
        member.setPlanExpiresAt(LocalDate.of(2026, 12, 20));
        when(members.findById(41L)).thenReturn(Optional.of(member));
        when(members.save(any(ManualMember.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(users.findById(7L)).thenReturn(Optional.of(staff(7L, Role.ADMIN)));
        when(pricing.findById(1L)).thenReturn(Optional.of(pricing()));
        when(payments.save(any(ManualPayment.class))).thenAnswer(invocation -> {
            ManualPayment payment = invocation.getArgument(0);
            payment.setId(90L);
            return payment;
        });
        when(members.existsByFullNameIgnoreCaseAndPhone("Ana Pérez", "+573001234567")).thenReturn(true);

        ManualMemberService service = service(members, payments, pricing, users, subscriptions);
        ManualMemberService.SaleResult renewal = service.renew(41L, new ManualMemberService.SaleInput(
                null, null, MembershipTerm.WEEK, null, null, null,
                PaymentMethod.TRANSFER, SaleOrigin.REFERRAL), 7L);

        assertThat(renewal.payment().previousExpiry()).isEqualTo(LocalDate.of(2026, 12, 20));
        assertThat(renewal.payment().periodStart()).isEqualTo(LocalDate.of(2026, 12, 21));
        assertThat(renewal.payment().periodEnd()).isEqualTo(LocalDate.of(2026, 12, 27));

        when(users.existsByPhone(anyString())).thenReturn(false);
        assertThatThrownBy(() -> service.create(new ManualMemberService.SaleInput(
                "Ana Pérez", "3001234567", MembershipTerm.MONTH, null, null, null,
                PaymentMethod.CASH, SaleOrigin.WALK_IN), 7L))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("Ya existe ese socio");
        verify(payments, times(1)).save(any(ManualPayment.class));
    }

    private static ManualMemberService service(ManualMemberRepository members, ManualPaymentRepository payments,
                                               MembershipPricingRepository pricing, UserRepository users,
                                               SubscriptionService subscriptions) {
        when(subscriptions.threshold()).thenReturn(5);
        return new ManualMemberService(members, payments, pricing, users, subscriptions,
                Clock.fixed(Instant.parse("2026-12-05T12:00:00Z"), ZoneOffset.UTC));
    }

    private static User staff(Long id, Role role) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        user.setFullName(role == Role.RECEPTION ? "Recepción" : "Admin");
        return user;
    }

    private static MembershipPricing pricing() {
        MembershipPricing pricing = new MembershipPricing();
        pricing.setDailyFee(new BigDecimal("10000"));
        pricing.setWeeklyFee(new BigDecimal("30000"));
        pricing.setFortnightlyFee(new BigDecimal("50000"));
        pricing.setMonthlyFee(new BigDecimal("100000"));
        pricing.setDailyPlanName("Día");
        pricing.setWeeklyPlanName("Semana");
        pricing.setFortnightlyPlanName("Quincena");
        pricing.setMonthlyPlanName("Mensual");
        return pricing;
    }
}
