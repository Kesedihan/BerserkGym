package com.berserkgym.admin;

import com.berserkgym.common.MonthlyRevenueProjection;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ManualPaymentRepository extends JpaRepository<ManualPayment, Long> {

    List<ManualPayment> findByManualMemberIdOrderByPaidAtDesc(Long manualMemberId);

    @Query("select coalesce(sum(payment.amount), 0) from ManualPayment payment where payment.paidAt >= :from and payment.paidAt < :to")
    BigDecimal sumBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query(value = """
            select to_char(paid_at at time zone :zone, 'YYYY-MM') as month, sum(amount) as amount
            from manual_payments
            where paid_at < :to
            group by 1
            order by 1
            """, nativeQuery = true)
    List<MonthlyRevenueProjection> findMonthlyRevenueBefore(@Param("to") Instant to, @Param("zone") String zone);
}
