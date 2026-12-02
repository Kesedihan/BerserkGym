package com.berserkgym.auth;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RefreshTokenRepository extends JpaRepository<RefreshToken, Long> {

    Optional<RefreshToken> findByTokenHash(String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from RefreshToken t where t.tokenHash = :tokenHash")
    Optional<RefreshToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RefreshToken t set t.revoked = true, t.revokedAt = coalesce(t.revokedAt, CURRENT_TIMESTAMP),
              t.graceRefreshTokenCiphertext = null, t.graceExpiresAt = null
            where t.user.id = :userId
            """)
    int revokeAllForUser(@Param("userId") Long userId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            update RefreshToken t set t.revoked = true, t.revokedAt = coalesce(t.revokedAt, CURRENT_TIMESTAMP),
              t.graceRefreshTokenCiphertext = null, t.graceExpiresAt = null
            where t.familyId = :familyId
            """)
    int revokeAllForFamily(@Param("familyId") UUID familyId);

    @Modifying
    @Query("""
            update RefreshToken t set t.graceRefreshTokenCiphertext = null, t.graceExpiresAt = null
            where t.graceExpiresAt <= :now
            """)
    int clearExpiredGraceTokens(@Param("now") Instant now);
}
