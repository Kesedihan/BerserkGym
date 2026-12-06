package com.berserkgym.admin;

import java.time.LocalDate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ManualMemberRepository extends JpaRepository<ManualMember, Long> {

    Page<ManualMember> findAllByOrderByUpdatedAtDesc(Pageable pageable);

    boolean existsByFullNameIgnoreCaseAndPhone(String fullName, String phone);

    long countByPlanExpiresAtGreaterThanEqual(LocalDate date);

    long countByPlanExpiresAtBetween(LocalDate from, LocalDate to);

    @Query("""
            select manualMember from ManualMember manualMember
            where lower(manualMember.fullName) like lower(concat('%', :query, '%'))
               or (:phoneDigits <> '' and manualMember.phone like concat('%', :phoneDigits, '%'))
            order by manualMember.updatedAt desc
            """)
    Page<ManualMember> search(@Param("query") String query, @Param("phoneDigits") String phoneDigits,
                              Pageable pageable);
}
