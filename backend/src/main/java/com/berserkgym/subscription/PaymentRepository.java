package com.berserkgym.subscription;

import com.berserkgym.common.MonthlyRevenueProjection;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    Optional<Payment> findFirstByUserIdOrderByPaidAtDesc(Long userId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.paidAt >= :from and p.paidAt < :to")
    BigDecimal sumBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query(value = """
            select to_char(paid_at at time zone :zone, 'YYYY-MM') as month, sum(amount) as amount
            from payments
            where paid_at < :to
            group by 1
            order by 1
            """, nativeQuery = true)
    List<MonthlyRevenueProjection> findMonthlyRevenueBefore(@Param("to") Instant to, @Param("zone") String zone);
}
