package com.berserkgym.access;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface GymAccessSettingsRepository extends JpaRepository<GymAccessSettings, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from GymAccessSettings s where s.id = :id")
    Optional<GymAccessSettings> findLockedById(@Param("id") Long id);
}
