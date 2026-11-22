package com.berserkgym.social;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface WorkoutCommentRepository extends JpaRepository<WorkoutComment, Long> {

    @Query("select c from WorkoutComment c join fetch c.user where c.session.id = :sessionId order by c.createdAt asc")
    List<WorkoutComment> findBySession(@Param("sessionId") Long sessionId);

    @Query("select c from WorkoutComment c join fetch c.user where c.session.id in :ids order by c.createdAt desc")
    List<WorkoutComment> findBySessions(@Param("ids") Collection<Long> sessionIds);
}
