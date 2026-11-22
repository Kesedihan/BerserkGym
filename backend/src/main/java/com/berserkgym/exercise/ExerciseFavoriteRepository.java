package com.berserkgym.exercise;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExerciseFavoriteRepository extends JpaRepository<ExerciseFavorite, Long> {

    @Query("select f.exercise.id from ExerciseFavorite f where f.user.id = :userId order by f.savedAt desc")
    List<Long> findExerciseIdsByUserId(@Param("userId") Long userId);

    @Query("select count(f) > 0 from ExerciseFavorite f where f.user.id = :userId and f.exercise.id = :exerciseId")
    boolean existsFavorite(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId);

    @Modifying
    @Query("delete from ExerciseFavorite f where f.user.id = :userId and f.exercise.id = :exerciseId")
    int deleteFavorite(@Param("userId") Long userId, @Param("exerciseId") Long exerciseId);
}
