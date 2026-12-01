package com.berserkgym.social;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StoryCollectionRepository extends JpaRepository<StoryCollection, Long> {

    @EntityGraph(attributePaths = "stories")
    List<StoryCollection> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<StoryCollection> findByIdAndUserId(Long id, Long userId);
}
