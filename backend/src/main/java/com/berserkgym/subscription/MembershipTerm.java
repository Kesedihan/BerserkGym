package com.berserkgym.subscription;

import java.time.LocalDate;

public enum MembershipTerm {
    DAY,
    WEEK,
    FORTNIGHT,
    MONTH,
    CUSTOM;

    public String label() {
        return switch (this) {
            case DAY -> "Día";
            case WEEK -> "Semana";
            case FORTNIGHT -> "Quincena";
            case MONTH -> "Mes";
            case CUSTOM -> "Personalizado";
        };
    }

    public LocalDate addTo(LocalDate date) {
        return switch (this) {
            case DAY -> date.plusDays(1);
            case WEEK -> date.plusWeeks(1);
            case FORTNIGHT -> date.plusDays(15);
            case MONTH -> date.plusMonths(1);
            case CUSTOM -> throw new IllegalStateException("El plazo personalizado requiere una duración en días");
        };
    }
}
