package com.berserkgym.social;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutLikeRepository extends JpaRepository<WorkoutLike, Long> {

    Optional<WorkoutLike> findBySessionIdAndUserId(Long sessionId, Long userId);

    long countBySessionId(Long sessionId);

    /** Filas: [sessionId, likes]. */
    @Query("select l.session.id, count(l) from WorkoutLike l where l.session.id in :ids group by l.session.id")
    List<Object[]> countBySessionIds(@Param("ids") Collection<Long> sessionIds);

    @Query("select l.session.id from WorkoutLike l where l.user.id = :userId and l.session.id in :ids")
    List<Long> likedByUser(@Param("userId") Long userId, @Param("ids") Collection<Long> sessionIds);
}
