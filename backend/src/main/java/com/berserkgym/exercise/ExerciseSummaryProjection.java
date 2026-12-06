package com.berserkgym.exercise;

import com.berserkgym.equipment.EquipmentStatus;

public interface ExerciseSummaryProjection {
    Long getId();
    String getName();
    MuscleGroup getMuscleGroup();
    Mechanic getMechanic();
    String getEquipmentType();
    Long getEquipmentId();
    String getEquipmentCode();
    EquipmentStatus getEquipmentStatus();
    boolean getAvailable();
    Long getAlternativeId();
    String getAlternativeName();
    Exercise.LiftKey getLiftKey();
    String getDescription();
    String getImageUrl();
    String getImageUrls();
    String getSourceId();
    String getBodyPart();
    String getTarget();
    String getSecondaryMuscles();
    boolean getHasVideoPath();
    String getVideoUrl();
    boolean getRankable();
}
