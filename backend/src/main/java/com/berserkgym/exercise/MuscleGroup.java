package com.berserkgym.exercise;

/** Grupos musculares del mapa de calor (RF-09). El frontend traduce cada valor a su etiqueta. */
public enum MuscleGroup {
    CHEST,
    BACK,
    SHOULDERS,
    BICEPS,
    TRICEPS,
    FOREARMS,
    ARMS,
    CORE,
    QUADRICEPS,
    HAMSTRINGS,
    ADDUCTORS,
    ABDUCTORS,
    LEGS,
    GLUTES,
    CALVES,
    NECK,
    CARDIO;

    public static java.util.List<MuscleGroup> rankableGroups() {
        return java.util.List.of(CHEST, BACK, SHOULDERS, BICEPS, TRICEPS, FOREARMS, CORE,
                QUADRICEPS, HAMSTRINGS, ADDUCTORS, ABDUCTORS, GLUTES, CALVES, NECK);
    }
}
