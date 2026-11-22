package com.berserkgym.user;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, Long>, JpaSpecificationExecutor<User> {

    Optional<User> findByPhone(String phone);

    @Query("select u from User u where lower(u.email) = lower(:email)")
    Optional<User> findByEmailIgnoreCase(@Param("email") String email);

    @Query("select count(u) > 0 from User u where lower(u.nickname) = lower(:nickname)")
    boolean existsByNicknameIgnoreCase(@Param("nickname") String nickname);

    @Query("select count(u) > 0 from User u where lower(u.email) = lower(:email)")
    boolean existsByEmailIgnoreCase(@Param("email") String email);

    boolean existsByPhone(String phone);

    boolean existsByRole(Role role);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update User u set u.monthlyFee = :monthlyFee")
    int updateMonthlyFeeForAll(@Param("monthlyFee") BigDecimal monthlyFee);

    Optional<User> findFirstByRoleOrderByIdAsc(Role role);

    @Query("""
            select u from User u
            where u.role = com.berserkgym.user.Role.USER and u.enabled = true and u.id <> :excludeId
              and (lower(u.nickname) like :q or lower(u.fullName) like :q)
            order by u.nickname
            """)
    List<User> searchAthletes(@Param("q") String likePattern, @Param("excludeId") Long excludeId, Pageable pageable);

    long countByRole(Role role);

    long countByRoleAndCreatedAtGreaterThanEqual(Role role, Instant from);

    long countByRoleAndPlanExpiresAtGreaterThanEqual(Role role, LocalDate date);

    long countByRoleAndPlanExpiresAtBetween(Role role, LocalDate from, LocalDate to);

    @Query("select u.createdAt from User u where u.role = com.berserkgym.user.Role.USER and u.createdAt >= :from")
    List<Instant> registrationDatesSince(@Param("from") Instant from);

    List<User> findByRoleAndEnabledTrue(Role role);
}
