package com.berserkgym.social;

import java.util.List;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FollowRepository extends JpaRepository<Follow, Long> {

    boolean existsByFollowerIdAndFollowedId(Long followerId, Long followedId);

    long countByFollowedId(Long followedId);

    long countByFollowerId(Long followerId);

    void deleteByFollowerIdAndFollowedId(Long followerId, Long followedId);

    @Query("select f.followed.id from Follow f where f.follower.id = :userId")
    List<Long> followingIds(@Param("userId") Long userId);

    @Query("select f.follower.id from Follow f where f.followed.id = :userId order by f.createdAt desc")
    List<Long> followerIds(@Param("userId") Long userId, Pageable pageable);

    @Query("select f.followed.id from Follow f where f.follower.id = :userId order by f.createdAt desc")
    List<Long> followingIds(@Param("userId") Long userId, Pageable pageable);
}
