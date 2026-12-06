package com.berserkgym.exercise;

import com.berserkgym.exercise.Exercise.LiftKey;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

final class ExerciseCatalogMapper {

    private static final Map<String, String> EQUIPMENT = Map.ofEntries(
            Map.entry("body only", "Peso corporal"),
            Map.entry("dumbbell", "Mancuerna"),
            Map.entry("cable", "Polea"),
            Map.entry("barbell", "Barra"),
            Map.entry("machine", "Máquina"),
            Map.entry("kettlebells", "Pesa rusa"),
            Map.entry("e-z curl bar", "Barra Z"));

    private static final Map<String, String> MUSCLES = Map.ofEntries(
            Map.entry("abs", "abdominales"),
            Map.entry("abdominals", "abdominales"),
            Map.entry("back", "espalda"),
            Map.entry("biceps", "bíceps"),
            Map.entry("brachialis", "braquial"),
            Map.entry("calves", "gemelos"),
            Map.entry("chest", "pecho"),
            Map.entry("delts", "deltoides"),
            Map.entry("deltoids", "deltoides"),
            Map.entry("forearms", "antebrazos"),
            Map.entry("glutes", "glúteos"),
            Map.entry("hamstrings", "isquiotibiales"),
            Map.entry("lats", "dorsales"),
            Map.entry("lower back", "zona lumbar"),
            Map.entry("middle back", "espalda media"),
            Map.entry("obliques", "oblicuos"),
            Map.entry("pectorals", "pectorales"),
            Map.entry("quads", "cuádriceps"),
            Map.entry("quadriceps", "cuádriceps"),
            Map.entry("rear deltoids", "deltoides posteriores"),
            Map.entry("shoulders", "hombros"),
            Map.entry("soleus", "sóleo"),
            Map.entry("trapezius", "trapecio"),
            Map.entry("traps", "trapecio"),
            Map.entry("triceps", "tríceps"),
            Map.entry("upper back", "espalda alta"),
            Map.entry("upper chest", "pecho superior"),
            Map.entry("adductors", "aductores"),
            Map.entry("abductors", "abductores"));

    private static final Map<String, MuscleGroup> MUSCLE_GROUPS = Map.ofEntries(
            Map.entry("abs", MuscleGroup.CORE),
            Map.entry("abdominals", MuscleGroup.CORE),
            Map.entry("biceps", MuscleGroup.BICEPS),
            Map.entry("brachialis", MuscleGroup.BICEPS),
            Map.entry("calves", MuscleGroup.CALVES),
            Map.entry("chest", MuscleGroup.CHEST),
            Map.entry("pectorals", MuscleGroup.CHEST),
            Map.entry("forearms", MuscleGroup.FOREARMS),
            Map.entry("glutes", MuscleGroup.GLUTES),
            Map.entry("hamstrings", MuscleGroup.HAMSTRINGS),
            Map.entry("lats", MuscleGroup.BACK),
            Map.entry("lower back", MuscleGroup.BACK),
            Map.entry("back", MuscleGroup.BACK),
            Map.entry("middle back", MuscleGroup.BACK),
            Map.entry("quads", MuscleGroup.QUADRICEPS),
            Map.entry("quadriceps", MuscleGroup.QUADRICEPS),
            Map.entry("shoulders", MuscleGroup.SHOULDERS),
            Map.entry("delts", MuscleGroup.SHOULDERS),
            Map.entry("traps", MuscleGroup.SHOULDERS),
            Map.entry("trapezius", MuscleGroup.SHOULDERS),
            Map.entry("triceps", MuscleGroup.TRICEPS),
            Map.entry("adductors", MuscleGroup.ADDUCTORS),
            Map.entry("abductors", MuscleGroup.ABDUCTORS));

    private static final Map<String, LiftKey> BENCHMARK_LIFTS = Map.of(
            "Barbell_Bench_Press_-_Medium_Grip", LiftKey.BENCH,
            "Barbell_Squat", LiftKey.SQUAT,
            "Barbell_Deadlift", LiftKey.DEADLIFT);

    private ExerciseCatalogMapper() {}

    static MuscleGroup muscleGroupForPrimaryMuscle(String source) {
        String normalized = normalize(source);
        MuscleGroup group = MUSCLE_GROUPS.get(normalized);
        if (group == null) {
            throw new IllegalArgumentException("Músculo principal de ejercicio desconocido: " + source);
        }
        return group;
    }

    static String equipment(String source, String sourceId) {
        if ("Ab_Roller".equals(sourceId)) return "Rueda abdominal";
        if (source == null || source.isBlank()) return "Peso corporal";
        if ("other".equals(normalize(source))) return "Peso corporal";
        return EQUIPMENT.getOrDefault(normalize(source), source);
    }

    static Mechanic mechanic(String source) {
        if (source == null || source.isBlank()) return Mechanic.UNKNOWN;
        return switch (normalize(source)) {
            case "compound" -> Mechanic.COMPOUND;
            case "isolation" -> Mechanic.ISOLATION;
            default -> throw new IllegalArgumentException("Mecánica de ejercicio desconocida: " + source);
        };
    }

    static String muscle(String source) {
        String normalized = normalize(source);
        return MUSCLES.getOrDefault(normalized, source);
    }

    static LiftKey liftKey(String sourceId) {
        return BENCHMARK_LIFTS.get(sourceId);
    }

    private static String normalize(String value) {
        return value == null ? "" : Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "").toLowerCase(Locale.ROOT).trim();
    }
}
