package com.berserkgym.subscription;

import java.time.LocalDate;

public enum MembershipTerm {
    DAY,
    WEEK,
    FORTNIGHT,
    MONTH;

    public LocalDate addTo(LocalDate date) {
        return switch (this) {
            case DAY -> date.plusDays(1);
            case WEEK -> date.plusWeeks(1);
            case FORTNIGHT -> date.plusDays(15);
            case MONTH -> date.plusMonths(1);
        };
    }
}
