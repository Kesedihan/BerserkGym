package com.berserkgym.admin;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ManualPaymentRepository extends JpaRepository<ManualPayment, Long> {

    interface RevenueEntry {
        Instant getPaidAt();
        BigDecimal getAmount();
    }

    List<ManualPayment> findByManualMemberIdOrderByPaidAtDesc(Long manualMemberId);

    @Query("select coalesce(sum(payment.amount), 0) from ManualPayment payment where payment.paidAt >= :from and payment.paidAt < :to")
    BigDecimal sumBetween(@Param("from") Instant from, @Param("to") Instant to);

    @Query("select payment.paidAt as paidAt, payment.amount as amount from ManualPayment payment where payment.paidAt < :to order by payment.paidAt")
    List<RevenueEntry> findRevenueHistoryBefore(@Param("to") Instant to);
}
