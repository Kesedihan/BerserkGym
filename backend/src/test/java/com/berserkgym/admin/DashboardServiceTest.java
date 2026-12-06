package com.berserkgym.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.admin.DashboardService.Dashboard;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.equipment.MaintenanceRecordRepository;
import com.berserkgym.subscription.PaymentRepository;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.Test;

class DashboardServiceTest {

    @Test
    void includesMonthlyRevenueForTheFullPaymentHistory() {
        PaymentRepository payments = mock(PaymentRepository.class);
        ManualPaymentRepository manualPayments = mock(ManualPaymentRepository.class);
        ManualMemberRepository manualMembers = mock(ManualMemberRepository.class);
        MaintenanceRecordRepository maintenance = mock(MaintenanceRecordRepository.class);
        UserRepository users = mock(UserRepository.class);
        AccessLogRepository accessLogs = mock(AccessLogRepository.class);
        EquipmentRepository equipment = mock(EquipmentRepository.class);
        SubscriptionService subscriptions = mock(SubscriptionService.class);
        DashboardService service = new DashboardService(payments, manualPayments, manualMembers, maintenance, users,
                accessLogs, equipment, subscriptions, Clock.fixed(Instant.parse("2026-12-01T10:00:00Z"), ZoneOffset.UTC));

        when(payments.sumBetween(any(Instant.class), any(Instant.class))).thenReturn(new BigDecimal("100.00"));
        when(manualPayments.sumBetween(any(Instant.class), any(Instant.class))).thenReturn(new BigDecimal("25.00"));
        List<PaymentRepository.RevenueEntry> history = List.of(
                revenue("2024-01-03T12:00:00Z", "100.25"),
                revenue("2024-01-28T12:00:00Z", "19.75"),
                revenue("2026-11-15T12:00:00Z", "85.50"));
        when(payments.findRevenueHistoryBefore(any(Instant.class))).thenReturn(history);
        List<ManualPaymentRepository.RevenueEntry> manualHistory = List.of(
                manualRevenue("2024-01-30T12:00:00Z", "20.00"),
                manualRevenue("2026-11-25T12:00:00Z", "14.50"));
        when(manualPayments.findRevenueHistoryBefore(any(Instant.class))).thenReturn(manualHistory);
        when(maintenance.findStartedBetween(any(Instant.class), any(Instant.class))).thenReturn(List.of());
        when(subscriptions.threshold()).thenReturn(7);
        when(users.countByRoleInAndPlanExpiresAtGreaterThanEqual(anyList(), any(LocalDate.class))).thenReturn(0L);
        when(users.countByRoleInAndPlanExpiresAtBetween(anyList(), any(LocalDate.class), any(LocalDate.class))).thenReturn(0L);
        when(users.registrationDatesSince(any(Instant.class))).thenReturn(List.of());
        when(users.countByRoleInAndCreatedAtGreaterThanEqual(anyList(), any(Instant.class))).thenReturn(0L);
        when(users.countByRoleIn(anyList())).thenReturn(0L);
        when(accessLogs.grantedBetween(any(Instant.class), any(Instant.class))).thenReturn(List.of());

        Dashboard dashboard = service.dashboard(null, null);

        assertEquals(new BigDecimal("125.00"), dashboard.revenue());
        assertEquals(36, dashboard.revenueByMonth().size());
        assertEquals(YearMonth.of(2024, 1), dashboard.revenueByMonth().get(0).month());
        assertEquals(140.0, dashboard.revenueByMonth().get(0).value(), 0.001);
        assertEquals(YearMonth.of(2026, 11), dashboard.revenueByMonth().get(34).month());
        assertEquals(100.0, dashboard.revenueByMonth().get(34).value(), 0.001);
        assertEquals(YearMonth.of(2026, 12), dashboard.revenueByMonth().get(35).month());
        assertEquals(0.0, dashboard.revenueByMonth().get(35).value(), 0.001);
    }

    private static PaymentRepository.RevenueEntry revenue(String paidAt, String amount) {
        PaymentRepository.RevenueEntry entry = mock(PaymentRepository.RevenueEntry.class);
        when(entry.getPaidAt()).thenReturn(Instant.parse(paidAt));
        when(entry.getAmount()).thenReturn(new BigDecimal(amount));
        return entry;
    }

    private static ManualPaymentRepository.RevenueEntry manualRevenue(String paidAt, String amount) {
        ManualPaymentRepository.RevenueEntry entry = mock(ManualPaymentRepository.RevenueEntry.class);
        when(entry.getPaidAt()).thenReturn(Instant.parse(paidAt));
        when(entry.getAmount()).thenReturn(new BigDecimal(amount));
        return entry;
    }
}
