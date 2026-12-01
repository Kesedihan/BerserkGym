package com.berserkgym.subscription;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    interface RevenueEntry {
        Instant getPaidAt();
        BigDecimal getAmount();
    }

    Optional<Payment> findFirstByUserIdOrderByPaidAtDesc(Long userId);

    @Query("select coalesce(sum(p.amount), 0) from Payment p where p.paidAt >= :from and p.paidAt < :to")
    BigDecimal sumBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select p.paidAt as paidAt, p.amount as amount from Payment p where p.paidAt < :to order by p.paidAt")
    List<RevenueEntry> findRevenueHistoryBefore(@Param("to") Instant to);
}
