package com.berserkgym.gamification;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ActivityDayRepository extends JpaRepository<ActivityDay, Long> {

    boolean existsByUserIdAndActivityDate(Long userId, LocalDate date);

    @Query("select a.activityDate from ActivityDay a where a.user.id = :userId and a.activityDate between :from and :to order by a.activityDate")
    List<LocalDate> datesBetween(@Param("userId") Long userId, @Param("from") LocalDate from, @Param("to") LocalDate to);

    /** Ranking de consistencia: días activos por usuario en el periodo. Filas: [userId, días]. */
    @Query("select a.user.id, count(a) from ActivityDay a where a.activityDate between :from and :to group by a.user.id")
    List<Object[]> countByUserBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);
}
