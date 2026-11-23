package com.berserkgym.workout;

import com.berserkgym.workout.WorkoutDtos.SetDto;

public final class ProgressionRules {

    private ProgressionRules() {}

    public record Goal(double weightKg, int reps, String recommendation) {}

    public static Goal next(SetDto lastSet) {
        if (lastSet.reps() >= 12) {
            double increment = Math.max(1, lastSet.weightKg() * 0.025);
            double nextWeight = Math.round((lastSet.weightKg() + increment) * 2) / 2.0;
            return new Goal(nextWeight, 8, "Completaste 12 repeticiones; prueba un poco más de peso y vuelve a 8 repeticiones.");
        }
        return new Goal(lastSet.weightKg(), Math.min(12, lastSet.reps() + 1),
                "Mantén el peso y busca una repetición más, hasta llegar a 12.");
    }
}
