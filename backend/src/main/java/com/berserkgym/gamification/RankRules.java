package com.berserkgym.gamification;

/**
 * Reglas puras (sin estado) de la gamificación, aisladas para poder testearlas y ajustarlas fácilmente.
 */
public final class RankRules {

    private RankRules() {}

    /**
     * Volumen histórico (kg = series × reps × peso) necesario para cada nivel muscular. Índice 0 = nivel 1.
     * Escala pensada para que un atleta constante suba ~1 nivel al mes en los grupos que entrena
     * (una sesión típica de pecho mueve 2.000-3.000 kg). Ajusta estos valores para cambiar el ritmo.
     */
    public static final double[] MUSCLE_THRESHOLDS = {0, 5_000, 15_000, 35_000, 60_000, 100_000, 150_000, 220_000, 300_000, 400_000};

    public static final int XP_PER_LEVEL = 1_000;

    public static int muscleLevel(double totalVolume) {
        int level = 1;
        for (int i = 0; i < MUSCLE_THRESHOLDS.length; i++) {
            if (totalVolume >= MUSCLE_THRESHOLDS[i]) {
                level = i + 1;
            }
        }
        return level;
    }

    public record RelativeStrengthGrade(int level, String label, Double nextThresholdKg, int progressPct) {}

    public static RelativeStrengthGrade relativeStrengthGrade(double estimatedOneRm, double[] percentileThresholdsKg) {
        if (percentileThresholdsKg.length != 4) {
            throw new IllegalArgumentException("Se requieren los percentiles 20, 50, 80 y 95");
        }
        int level = 1;
        for (double threshold : percentileThresholdsKg) {
            if (estimatedOneRm >= threshold) {
                level++;
            }
        }
        Double next = level == 5 ? null : percentileThresholdsKg[level - 1];
        double lower = level == 1 ? 0 : percentileThresholdsKg[level - 2];
        int progress = next == null || next <= lower ? 100
                : (int) Math.round((estimatedOneRm - lower) * 100 / (next - lower));
        return new RelativeStrengthGrade(level, strengthLabel(level), next, Math.max(0, Math.min(100, progress)));
    }

    private static String strengthLabel(int level) {
        return switch (level) {
            case 1 -> "Base · bajo P20";
            case 2 -> "P20–P50";
            case 3 -> "P50–P80";
            case 4 -> "P80–P95";
            default -> "Élite · P95+";
        };
    }

    /** Volumen necesario para el siguiente nivel, o null si ya está en el máximo. */
    public static Double nextMuscleThreshold(int level) {
        return level >= MUSCLE_THRESHOLDS.length ? null : MUSCLE_THRESHOLDS[level];
    }

    /** Escala de color del mapa de calor: Base (1-2), Fuerza (3), Élite (4+). */
    public static String tier(int level) {
        return level >= 4 ? "ELITE" : level == 3 ? "STRENGTH" : "BASE";
    }

    /** 1RM estimado (fórmula de Epley). */
    public static double estimatedOneRm(double weight, int reps) {
        if (reps <= 0 || weight <= 0) {
            return 0;
        }
        return reps == 1 ? weight : weight * (1 + reps / 30.0);
    }

    public static int globalLevel(int xp) {
        return xp / XP_PER_LEVEL + 1;
    }

    public static String title(int level) {
        if (level >= 10) return "Leyenda";
        if (level >= 6) return "Berserker";
        if (level >= 3) return "Guerrero";
        return "Novato";
    }

    /** XP por entrenamiento completado: base + volumen (con tope) + bonus por subir rangos y por PR. */
    public static int workoutXp(double volume, int muscleLevelsGained, boolean personalRecord) {
        return 50 + (int) Math.min(100, volume / 250) + 25 * muscleLevelsGained + (personalRecord ? 20 : 0);
    }
}
