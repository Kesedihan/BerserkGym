package com.berserkgym.subscription;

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

    List<Payment> findByPaidAtGreaterThanEqual(Instant from);
}
