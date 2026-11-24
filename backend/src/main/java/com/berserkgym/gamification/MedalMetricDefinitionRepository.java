package com.berserkgym.gamification;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MedalMetricDefinitionRepository extends JpaRepository<MedalMetricDefinition, Long> {
    boolean existsByNameIgnoreCase(String name);

    java.util.List<MedalMetricDefinition> findAllByOrderByNameAsc();
}
