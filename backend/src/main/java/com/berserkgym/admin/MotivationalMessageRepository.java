package com.berserkgym.admin;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface MotivationalMessageRepository extends JpaRepository<MotivationalMessage, Long> {
    List<MotivationalMessage> findAllByActiveTrueOrderById();

    @Query("""
            select m from MotivationalMessage m
            where (:active is null or m.active = :active)
              and (:query is null or lower(m.text) like lower(concat('%', :query, '%')))
            order by m.id
            """)
    Page<MotivationalMessage> findFiltered(@Param("active") Boolean active, @Param("query") String query, Pageable pageable);

    long countByActiveTrue();
}
