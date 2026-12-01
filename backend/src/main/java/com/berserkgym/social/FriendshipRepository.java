package com.berserkgym.social;

import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface FriendshipRepository extends JpaRepository<Friendship, Long> {

    @Query("""
            select case when f.requester.id = :userId then f.addressee.id else f.requester.id end
            from Friendship f
            where f.status = com.berserkgym.social.Friendship.Status.ACCEPTED
              and (f.requester.id = :userId or f.addressee.id = :userId)
            """)
    List<Long> friendIds(@Param("userId") Long userId);

    @Query("""
            select f from Friendship f join fetch f.requester join fetch f.addressee
            where f.status = com.berserkgym.social.Friendship.Status.ACCEPTED
              and (f.requester.id = :userId or f.addressee.id = :userId)
            order by f.respondedAt desc
            """)
    List<Friendship> acceptedOf(@Param("userId") Long userId);

    @Query(value = """
            select f from Friendship f join fetch f.requester join fetch f.addressee
            where f.status = com.berserkgym.social.Friendship.Status.ACCEPTED
              and ((f.requester.id = :userId and f.addressee.enabled = true and f.addressee.athleteAccess = true
                    and f.addressee.role <> com.berserkgym.user.Role.ADMIN)
                or (f.addressee.id = :userId and f.requester.enabled = true and f.requester.athleteAccess = true
                    and f.requester.role <> com.berserkgym.user.Role.ADMIN))
            order by f.respondedAt desc
            """,
            countQuery = """
            select count(f) from Friendship f
            where f.status = com.berserkgym.social.Friendship.Status.ACCEPTED
              and ((f.requester.id = :userId and f.addressee.enabled = true and f.addressee.athleteAccess = true
                    and f.addressee.role <> com.berserkgym.user.Role.ADMIN)
                or (f.addressee.id = :userId and f.requester.enabled = true and f.requester.athleteAccess = true
                    and f.requester.role <> com.berserkgym.user.Role.ADMIN))
            """)
    Page<Friendship> acceptedPageOf(@Param("userId") Long userId, Pageable pageable);

    @Query("""
            select f from Friendship f
            where (f.requester.id = :a and f.addressee.id = :b) or (f.requester.id = :b and f.addressee.id = :a)
            """)
    Optional<Friendship> between(@Param("a") Long a, @Param("b") Long b);

    @Query("select f from Friendship f join fetch f.requester where f.addressee.id = :userId and f.status = com.berserkgym.social.Friendship.Status.PENDING order by f.createdAt desc")
    List<Friendship> incoming(@Param("userId") Long userId);

    @Query("select f from Friendship f join fetch f.addressee where f.requester.id = :userId and f.status = com.berserkgym.social.Friendship.Status.PENDING order by f.createdAt desc")
    List<Friendship> outgoing(@Param("userId") Long userId);

    @Query("select f from Friendship f where (f.requester.id = :userId or f.addressee.id = :userId)")
    List<Friendship> allOf(@Param("userId") Long userId);
}
