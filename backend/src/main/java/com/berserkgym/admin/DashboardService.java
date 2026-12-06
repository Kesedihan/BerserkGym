package com.berserkgym.admin;

import com.berserkgym.access.AccessLogRepository;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.equipment.EquipmentStatus;
import com.berserkgym.equipment.MaintenanceRecord;
import com.berserkgym.equipment.MaintenanceRecordRepository;
import com.berserkgym.admin.ManualPaymentRepository.RevenueEntry;
import com.berserkgym.subscription.PaymentRepository;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.UserRepository;
import java.math.BigDecimal;
import java.time.*;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-14 y RF-15: KPIs financieros, de suscripciones y mapa de calor de afluencia. */
@Service
public class DashboardService {

    /** Franjas de 2 horas de 06:00 a 22:00 (como en el diseño). */
    public static final int FIRST_HOUR = 6;
    public static final int SLOT_HOURS = 2;
    public static final int SLOTS = 8;

    private final PaymentRepository payments;
    private final ManualPaymentRepository manualPayments;
    private final ManualMemberRepository manualMembers;
    private final MaintenanceRecordRepository maintenance;
    private final UserRepository users;
    private final AccessLogRepository accessLogs;
    private final EquipmentRepository equipment;
    private final SubscriptionService subscriptions;
    private final Clock clock;

    public DashboardService(PaymentRepository payments, ManualPaymentRepository manualPayments,
                            ManualMemberRepository manualMembers, MaintenanceRecordRepository maintenance,
                            UserRepository users, AccessLogRepository accessLogs, EquipmentRepository equipment,
                            SubscriptionService subscriptions, Clock clock) {
        this.payments = payments;
        this.manualPayments = manualPayments;
        this.manualMembers = manualMembers;
        this.maintenance = maintenance;
        this.users = users;
        this.accessLogs = accessLogs;
        this.equipment = equipment;
        this.subscriptions = subscriptions;
        this.clock = clock;
    }

    public record MonthValue(YearMonth month, double value) {}

    public record Heatmap(LocalDate weekStart, LocalDate weekEnd, List<String> slots, List<List<Integer>> counts,
                          int max, DayOfWeek peakDay, String peakSlot, int peakCount, int total) {}

    public record Dashboard(YearMonth month, BigDecimal revenue, BigDecimal maintenanceCost, BigDecimal maintenancePaid,
                            BigDecimal maintenancePending, BigDecimal netProfit, long plansUpToDate, long expiringSoon,
                            int expiringThresholdDays, long registeredUsers, long newUsersThisMonth,
                            List<MonthValue> registrationsByMonth, List<MonthValue> revenueByMonth, Heatmap attendance,
                            long equipmentAvailable, long equipmentTotal) {}

    private record RevenuePoint(Instant paidAt, BigDecimal amount) {}

    @Transactional(readOnly = true)
    public Dashboard dashboard(YearMonth month, LocalDate weekStart) {
        ZoneId zone = clock.getZone();
        LocalDate today = LocalDate.now(clock);
        YearMonth m = month != null ? month : YearMonth.from(today);
        Instant from = m.atDay(1).atStartOfDay(zone).toInstant();
        Instant to = m.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();

        BigDecimal revenue = payments.sumBetween(from, to).add(manualPayments.sumBetween(from, to));
        List<MaintenanceRecord> records = maintenance.findStartedBetween(from, to);
        BigDecimal cost = records.stream().map(MaintenanceRecord::effectiveCost).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal paid = records.stream().filter(MaintenanceRecord::isPaid).map(MaintenanceRecord::effectiveCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        int threshold = subscriptions.threshold();
        List<Role> athleteRoles = List.of(Role.USER, Role.TRAINER);
        long upToDate = users.countByRoleInAndPlanExpiresAtGreaterThanEqual(athleteRoles, today)
                + manualMembers.countByPlanExpiresAtGreaterThanEqual(today);
        long expiring = users.countByRoleInAndPlanExpiresAtBetween(athleteRoles, today, today.plusDays(threshold))
                + manualMembers.countByPlanExpiresAtBetween(today, today.plusDays(threshold));

        // Altas por mes (últimos 12 meses) e ingresos de todo el histórico.
        YearMonth current = YearMonth.from(today);
        Instant yearAgo = current.minusMonths(11).atDay(1).atStartOfDay(zone).toInstant();
        Map<YearMonth, Long> regs = users.registrationDatesSince(yearAgo).stream()
                .collect(Collectors.groupingBy(i -> YearMonth.from(i.atZone(zone)), Collectors.counting()));
        List<MonthValue> registrations = new ArrayList<>();
        for (int i = 11; i >= 0; i--) {
            YearMonth ym = current.minusMonths(i);
            registrations.add(new MonthValue(ym, regs.getOrDefault(ym, 0L)));
        }
        Instant nextMonth = current.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();
        Stream<RevenuePoint> revenueEntries = Stream.concat(
                payments.findRevenueHistoryBefore(nextMonth).stream()
                        .map(entry -> new RevenuePoint(entry.getPaidAt(), entry.getAmount())),
                manualPayments.findRevenueHistoryBefore(nextMonth).stream()
                        .map(entry -> new RevenuePoint(entry.getPaidAt(), entry.getAmount())));
        Map<YearMonth, BigDecimal> rev = revenueEntries
                .collect(Collectors.groupingBy(
                        entry -> YearMonth.from(entry.paidAt().atZone(zone)),
                        Collectors.mapping(RevenuePoint::amount,
                                Collectors.reducing(BigDecimal.ZERO, BigDecimal::add))));
        List<MonthValue> revenueByMonth = new ArrayList<>();
        YearMonth firstRevenueMonth = rev.keySet().stream().min(YearMonth::compareTo).orElse(current);
        for (YearMonth ym = firstRevenueMonth; !ym.isAfter(current); ym = ym.plusMonths(1)) {
            revenueByMonth.add(new MonthValue(ym, rev.getOrDefault(ym, BigDecimal.ZERO).doubleValue()));
        }

        long newThisMonth = users.countByRoleInAndCreatedAtGreaterThanEqual(athleteRoles, current.atDay(1).atStartOfDay(zone).toInstant());

        return new Dashboard(m, revenue, cost, paid, cost.subtract(paid), revenue.subtract(cost), upToDate, expiring, threshold,
                users.countByRoleIn(athleteRoles), newThisMonth, registrations, revenueByMonth, heatmap(weekStart),
                equipment.countByStatus(EquipmentStatus.AVAILABLE), equipment.count());
    }

    /** RF-15: accesos por día de la semana y franja de 2 horas. */
    @Transactional(readOnly = true)
    public Heatmap heatmap(LocalDate weekStart) {
        ZoneId zone = clock.getZone();
        LocalDate start = (weekStart != null ? weekStart : LocalDate.now(clock))
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate end = start.plusDays(6);
        int[][] grid = new int[SLOTS][7];
        for (Instant at : accessLogs.grantedBetween(start.atStartOfDay(zone).toInstant(), end.plusDays(1).atStartOfDay(zone).toInstant())) {
            ZonedDateTime z = at.atZone(zone);
            int slot = (z.getHour() - FIRST_HOUR) / SLOT_HOURS;
            if (z.getHour() >= FIRST_HOUR && slot < SLOTS) {
                grid[slot][z.getDayOfWeek().getValue() - 1]++;
            }
        }
        List<String> slots = new ArrayList<>();
        List<List<Integer>> counts = new ArrayList<>();
        int max = 0, peak = 0, peakSlot = 0, peakDay = 0, total = 0;
        for (int s = 0; s < SLOTS; s++) {
            int h = FIRST_HOUR + s * SLOT_HOURS;
            slots.add("%02d-%02d".formatted(h, h + SLOT_HOURS));
            List<Integer> row = new ArrayList<>();
            for (int d = 0; d < 7; d++) {
                int v = grid[s][d];
                row.add(v);
                total += v;
                if (v > peak) {
                    peak = v;
                    peakSlot = s;
                    peakDay = d;
                }
                max = Math.max(max, v);
            }
            counts.add(row);
        }
        return new Heatmap(start, end, slots, counts, max, peak == 0 ? null : DayOfWeek.of(peakDay + 1),
                peak == 0 ? null : slots.get(peakSlot), peak, total);
    }

    static <T> Function<T, T> id() {
        return Function.identity();
    }
}
