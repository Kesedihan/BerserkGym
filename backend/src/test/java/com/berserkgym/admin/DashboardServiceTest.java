package com.berserkgym.admin;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.admin.DashboardService.Dashboard;
import com.berserkgym.common.MonthlyRevenueProjection;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.equipment.MaintenanceCostTotalsProjection;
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
        List<MonthlyRevenueProjection> history = List.of(
                revenue("2024-01", "120.00"), revenue("2026-11", "85.50"));
        List<MonthlyRevenueProjection> manualHistory = List.of(
                manualRevenue("2024-01", "20.00"), manualRevenue("2026-11", "14.50"));
        when(payments.findMonthlyRevenueBefore(any(Instant.class), any())).thenReturn(history);
        when(manualPayments.findMonthlyRevenueBefore(any(Instant.class), any())).thenReturn(manualHistory);
        MaintenanceCostTotalsProjection costTotals = mock(MaintenanceCostTotalsProjection.class);
        when(costTotals.getCost()).thenReturn(BigDecimal.ZERO);
        when(costTotals.getPaid()).thenReturn(BigDecimal.ZERO);
        when(maintenance.costTotalsStartedBetween(any(Instant.class), any(Instant.class))).thenReturn(costTotals);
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

    private static MonthlyRevenueProjection revenue(String month, String amount) {
        MonthlyRevenueProjection entry = mock(MonthlyRevenueProjection.class);
        when(entry.getMonth()).thenReturn(month);
        when(entry.getAmount()).thenReturn(new BigDecimal(amount));
        return entry;
    }

    private static MonthlyRevenueProjection manualRevenue(String month, String amount) {
        MonthlyRevenueProjection entry = mock(MonthlyRevenueProjection.class);
        when(entry.getMonth()).thenReturn(month);
        when(entry.getAmount()).thenReturn(new BigDecimal(amount));
        return entry;
    }
}
