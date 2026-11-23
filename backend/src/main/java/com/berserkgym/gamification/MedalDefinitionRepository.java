package com.berserkgym.gamification;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MedalDefinitionRepository extends JpaRepository<MedalDefinition, Long> {
    List<MedalDefinition> findAllByOrderByIdDesc();

    List<MedalDefinition> findByActiveTrueOrderById();
}
