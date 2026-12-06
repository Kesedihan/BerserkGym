package com.berserkgym.exercise;

import com.berserkgym.equipment.Equipment;
import com.berserkgym.equipment.EquipmentStatus;
import java.util.List;

public record ExerciseDto(Long id, String name, MuscleGroup muscleGroup, Mechanic mechanic, String equipmentType,
                          Long equipmentId, String equipmentCode, EquipmentStatus equipmentStatus, boolean available,
                          Long alternativeId, String alternativeName, Exercise.LiftKey liftKey, String description,
                          String imageUrl, List<String> imageUrls, String sourceId, String bodyPart, String target,
                          List<String> secondaryMuscles, String instructionsEs, String videoUrl, boolean rankable) {

    public static ExerciseDto of(Exercise e) {
        return from(e, true);
    }

    public static ExerciseDto summary(Exercise e) {
        return from(e, false);
    }

    public static ExerciseDto summary(ExerciseSummaryProjection e) {
        return new ExerciseDto(e.getId(), e.getName(), e.getMuscleGroup(), e.getMechanic(), e.getEquipmentType(),
                e.getEquipmentId(), e.getEquipmentCode(), e.getEquipmentStatus(), e.getAvailable(),
                e.getAlternativeId(), e.getAlternativeName(), e.getLiftKey(), e.getDescription(), e.getImageUrl(),
                imageUrls(e.getImageUrls(), e.getImageUrl()), e.getSourceId(), e.getBodyPart(), e.getTarget(),
                splitMuscles(e.getSecondaryMuscles()), null,
                e.getHasVideoPath() ? "exercises/" + e.getId() + "/video" : e.getVideoUrl(), e.getRankable());
    }

    private static ExerciseDto from(Exercise e, boolean includeInstructions) {
        Equipment eq = e.getEquipment();
        Exercise alt = e.getAlternative();
        return new ExerciseDto(e.getId(), e.getName(), e.getMuscleGroup(), e.getMechanic(), e.getEquipmentType(),
                eq == null ? null : eq.getId(), eq == null ? null : eq.getCode(), eq == null ? null : eq.getStatus(),
                e.isAvailable(), alt == null ? null : alt.getId(), alt == null ? null : alt.getName(), e.getLiftKey(),
                e.getDescription(), e.getImageUrl(), imageUrls(e), e.getSourceId(), e.getBodyPart(), e.getTarget(),
                splitMuscles(e.getSecondaryMuscles()),
                includeInstructions ? e.getInstructionsEs() : null,
                e.getVideoPath() == null ? e.getVideoUrl() : "exercises/" + e.getId() + "/video", e.isRankable());
    }

    private static List<String> imageUrls(Exercise e) {
        return imageUrls(e.getImageUrls(), e.getImageUrl());
    }

    private static List<String> imageUrls(String imageUrls, String imageUrl) {
        if (imageUrls != null && !imageUrls.isBlank()) {
            return List.of(imageUrls.split("\\|"));
        }
        return imageUrl == null || imageUrl.isBlank() ? List.of() : List.of(imageUrl);
    }

    private static List<String> splitMuscles(String value) {
        return value == null || value.isBlank() ? List.of() : List.of(value.split("\\|"));
    }
}
