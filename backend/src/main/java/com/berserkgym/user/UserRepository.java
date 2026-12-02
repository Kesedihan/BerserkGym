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
    @Query("""
            update User u set u.planName = case u.membershipTerm
                when com.berserkgym.subscription.MembershipTerm.DAY then :dailyPlanName
                when com.berserkgym.subscription.MembershipTerm.WEEK then :weeklyPlanName
                when com.berserkgym.subscription.MembershipTerm.FORTNIGHT then :fortnightlyPlanName
                when com.berserkgym.subscription.MembershipTerm.MONTH then :monthlyPlanName
                else u.planName end
            where u.membershipTerm is not null
            """)
    int updatePlanNamesForMembershipTerms(@Param("dailyPlanName") String dailyPlanName,
                                          @Param("weeklyPlanName") String weeklyPlanName,
                                          @Param("fortnightlyPlanName") String fortnightlyPlanName,
                                          @Param("monthlyPlanName") String monthlyPlanName);

    Optional<User> findFirstByRoleOrderByIdAsc(Role role);

    @Query("""
            select u from User u
            where u.athleteAccess = true and u.role <> com.berserkgym.user.Role.ADMIN
              and u.enabled = true and u.id <> :excludeId
              and (lower(u.nickname) like :q or lower(u.fullName) like :q)
            order by u.nickname
            """)
    List<User> searchAthletes(@Param("q") String likePattern, @Param("excludeId") Long excludeId, Pageable pageable);

    long countByRole(Role role);

    long countByRoleIn(List<Role> roles);

    long countByRoleInAndCreatedAtGreaterThanEqual(List<Role> roles, Instant from);

    long countByRoleInAndPlanExpiresAtGreaterThanEqual(List<Role> roles, LocalDate date);

    long countByRoleInAndPlanExpiresAtBetween(List<Role> roles, LocalDate from, LocalDate to);

    long countByRoleAndCreatedAtGreaterThanEqual(Role role, Instant from);

    long countByRoleAndPlanExpiresAtGreaterThanEqual(Role role, LocalDate date);

    long countByRoleAndPlanExpiresAtBetween(Role role, LocalDate from, LocalDate to);

    @Query("""
            select u.createdAt from User u
            where u.role in (com.berserkgym.user.Role.USER, com.berserkgym.user.Role.TRAINER)
              and u.createdAt >= :from
            """)
    List<Instant> registrationDatesSince(@Param("from") Instant from);

    List<User> findByRoleAndEnabledTrue(Role role);

    List<User> findByRoleInAndEnabledTrue(List<Role> roles);

    List<User> findByPlanExpiresAtAndEnabledTrue(LocalDate planExpiresAt);

    @Query("""
            select u from User u
            where u.athleteAccess = true and u.role <> com.berserkgym.user.Role.ADMIN and u.enabled = true
            """)
    List<User> findEnabledAthletes();

    @Query("""
            select u from User u
            where u.athleteAccess = true and u.role <> com.berserkgym.user.Role.ADMIN
              and u.enabled = true and u.strengthReferenceSex = :sex
              and u.weightKg >= :minWeight and (:maxWeight is null or u.weightKg < :maxWeight)
            """)
    List<User> findRankCohort(@Param("sex") StrengthReferenceSex sex, @Param("minWeight") double minWeight,
                              @Param("maxWeight") Double maxWeight);

}
