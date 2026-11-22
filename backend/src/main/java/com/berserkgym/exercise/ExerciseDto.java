package com.berserkgym.exercise;

import com.berserkgym.equipment.Equipment;
import com.berserkgym.equipment.EquipmentStatus;

public record ExerciseDto(Long id, String name, MuscleGroup muscleGroup, Mechanic mechanic, String equipmentType,
                          Long equipmentId, String equipmentCode, EquipmentStatus equipmentStatus, boolean available,
                          Long alternativeId, String alternativeName, Exercise.LiftKey liftKey, String description,
                          String imageUrl) {

    public static ExerciseDto of(Exercise e) {
        Equipment eq = e.getEquipment();
        Exercise alt = e.getAlternative();
        return new ExerciseDto(e.getId(), e.getName(), e.getMuscleGroup(), e.getMechanic(), e.getEquipmentType(),
                eq == null ? null : eq.getId(), eq == null ? null : eq.getCode(), eq == null ? null : eq.getStatus(),
                e.isAvailable(), alt == null ? null : alt.getId(), alt == null ? null : alt.getName(), e.getLiftKey(),
                e.getDescription(), e.getImageUrl());
    }
}
