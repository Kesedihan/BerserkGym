package com.berserkgym.exercise;

import com.berserkgym.exercise.Exercise.LiftKey;
import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

final class ExerciseCatalogMapper {

    private static final Map<String, String> EQUIPMENT = Map.ofEntries(
            Map.entry("body weight", "Peso corporal"),
            Map.entry("dumbbell", "Mancuerna"),
            Map.entry("cable", "Polea"),
            Map.entry("barbell", "Barra"),
            Map.entry("leverage machine", "Máquina de palanca"),
            Map.entry("band", "Banda elástica"),
            Map.entry("smith machine", "Máquina Smith"),
            Map.entry("kettlebell", "Pesa rusa"),
            Map.entry("weighted", "Lastre"),
            Map.entry("stability ball", "Balón de estabilidad"),
            Map.entry("ez barbell", "Barra Z"),
            Map.entry("assisted", "Máquina asistida"),
            Map.entry("sled machine", "Trineo"),
            Map.entry("medicine ball", "Balón medicinal"),
            Map.entry("rope", "Cuerda"),
            Map.entry("roller", "Rodillo"),
            Map.entry("resistance band", "Banda de resistencia"),
            Map.entry("bosu ball", "Bosu"),
            Map.entry("olympic barbell", "Barra olímpica"),
            Map.entry("wheel roller", "Rueda abdominal"),
            Map.entry("upper body ergometer", "Ergómetro de tren superior"),
            Map.entry("skierg machine", "SkiErg"),
            Map.entry("hammer", "Martillo"),
            Map.entry("stationary bike", "Bicicleta estática"),
            Map.entry("tire", "Neumático"),
            Map.entry("trap bar", "Barra hexagonal"),
            Map.entry("elliptical machine", "Elíptica"),
            Map.entry("stepmill machine", "Escaladora"));

    private static final Map<String, String> MUSCLES = Map.ofEntries(
            Map.entry("abs", "abdominales"),
            Map.entry("abdominals", "abdominales"),
            Map.entry("ankle stabilizers", "estabilizadores del tobillo"),
            Map.entry("ankles", "tobillos"),
            Map.entry("back", "espalda"),
            Map.entry("biceps", "bíceps"),
            Map.entry("brachialis", "braquial"),
            Map.entry("calves", "gemelos"),
            Map.entry("chest", "pecho"),
            Map.entry("core", "zona media"),
            Map.entry("delts", "deltoides"),
            Map.entry("deltoids", "deltoides"),
            Map.entry("feet", "pies"),
            Map.entry("forearms", "antebrazos"),
            Map.entry("glutes", "glúteos"),
            Map.entry("grip muscles", "músculos de agarre"),
            Map.entry("groin", "ingle"),
            Map.entry("hamstrings", "isquiotibiales"),
            Map.entry("hands", "manos"),
            Map.entry("hip flexors", "flexores de cadera"),
            Map.entry("inner thighs", "muslos internos"),
            Map.entry("latissimus dorsi", "dorsal ancho"),
            Map.entry("lats", "dorsales"),
            Map.entry("lower abs", "abdominales inferiores"),
            Map.entry("lower back", "zona lumbar"),
            Map.entry("obliques", "oblicuos"),
            Map.entry("pectorals", "pectorales"),
            Map.entry("quads", "cuádriceps"),
            Map.entry("quadriceps", "cuádriceps"),
            Map.entry("rear deltoids", "deltoides posteriores"),
            Map.entry("rhomboids", "romboides"),
            Map.entry("rotator cuff", "manguito rotador"),
            Map.entry("shins", "espinillas"),
            Map.entry("shoulders", "hombros"),
            Map.entry("soleus", "sóleo"),
            Map.entry("sternocleidomastoid", "esternocleidomastoideo"),
            Map.entry("trapezius", "trapecio"),
            Map.entry("traps", "trapecio"),
            Map.entry("triceps", "tríceps"),
            Map.entry("upper back", "espalda alta"),
            Map.entry("upper chest", "pecho superior"),
            Map.entry("wrist extensors", "extensores de la muñeca"),
            Map.entry("wrist flexors", "flexores de la muñeca"),
            Map.entry("wrists", "muñecas"),
            Map.entry("cardiovascular system", "sistema cardiovascular"),
            Map.entry("adductors", "aductores"),
            Map.entry("serratus anterior", "serrato anterior"),
            Map.entry("abductors", "abductores"),
            Map.entry("levator scapulae", "elevador de la escápula"));

    private static final Map<String, LiftKey> BENCHMARK_LIFTS = Map.of(
            "0025", LiftKey.BENCH,
            "1436", LiftKey.SQUAT,
            "0032", LiftKey.DEADLIFT);

    private ExerciseCatalogMapper() {}

    static MuscleGroup muscleGroup(String category) {
        return switch (category.toLowerCase(Locale.ROOT)) {
            case "chest" -> MuscleGroup.CHEST;
            case "back" -> MuscleGroup.BACK;
            case "shoulders" -> MuscleGroup.SHOULDERS;
            case "neck" -> MuscleGroup.NECK;
            case "upper arms", "lower arms" -> MuscleGroup.ARMS;
            case "waist" -> MuscleGroup.CORE;
            case "upper legs" -> MuscleGroup.LEGS;
            case "lower legs" -> MuscleGroup.CALVES;
            case "cardio" -> MuscleGroup.CARDIO;
            default -> throw new IllegalArgumentException("Categoría de ejercicio desconocida: " + category);
        };
    }

    static MuscleGroup muscleGroup(String category, String target) {
        String normalizedCategory = normalize(category);
        String normalizedTarget = normalize(target);
        if ("upper arms".equals(normalizedCategory)) {
            if (normalizedTarget.contains("triceps")) return MuscleGroup.TRICEPS;
            if (normalizedTarget.contains("biceps") || normalizedTarget.contains("brachialis")) return MuscleGroup.BICEPS;
            if (normalizedTarget.contains("forearm")) return MuscleGroup.FOREARMS;
        } else if ("lower arms".equals(normalizedCategory)) {
            return MuscleGroup.FOREARMS;
        } else if ("upper legs".equals(normalizedCategory)) {
            if (normalizedTarget.contains("glute") || normalizedTarget.contains("hip extensor")) return MuscleGroup.GLUTES;
            if (normalizedTarget.contains("hamstring")) return MuscleGroup.HAMSTRINGS;
            if (normalizedTarget.contains("quad")) return MuscleGroup.QUADRICEPS;
            if (normalizedTarget.contains("adductor")) return MuscleGroup.ADDUCTORS;
            if (normalizedTarget.contains("abductor")) return MuscleGroup.ABDUCTORS;
        }
        return muscleGroup(normalizedCategory);
    }

    static String equipment(String source) {
        return EQUIPMENT.getOrDefault(normalize(source), source);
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
