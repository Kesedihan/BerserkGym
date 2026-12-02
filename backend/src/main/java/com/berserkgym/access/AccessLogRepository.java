package com.berserkgym.access;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AccessLogRepository extends JpaRepository<AccessLog, Long> {

    @Query("select a from AccessLog a join fetch a.user left join fetch a.validatedBy order by a.scannedAt desc")
    List<AccessLog> findRecent(Pageable pageable);

    long countByGrantedTrueAndScannedAtGreaterThanEqual(Instant from);

    @Query("select a.scannedAt from AccessLog a where a.granted = true and a.scannedAt >= :from and a.scannedAt < :to")
    List<Instant> grantedBetween(@Param("from") Instant from, @Param("to") Instant to);

    Optional<AccessLog> findFirstByUserIdAndGrantedTrueOrderByScannedAtDesc(Long userId);

    List<AccessLog> findTop10ByUserIdAndGrantedTrueOrderByScannedAtDesc(Long userId);

    Optional<AccessLog> findFirstByUserIdAndMethodAndGrantedTrueAndScannedAtGreaterThanEqualOrderByScannedAtDesc(
            Long userId, AccessLog.Method method, Instant scannedAt);
}
