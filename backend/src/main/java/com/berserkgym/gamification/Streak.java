package com.berserkgym.gamification;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "streaks")
@Getter
@Setter
@NoArgsConstructor
public class Streak {

    @Id
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "current_streak", nullable = false)
    private int currentStreak;

    @Column(name = "best_streak", nullable = false)
    private int bestStreak;

    @Column(name = "last_active_date")
    private LocalDate lastActiveDate;

    /** "Congelador de racha": máximo 1. Protege un día de descanso sin perder la racha. */
    @Column(name = "freezes_available", nullable = false)
    private int freezesAvailable = 1;

    /** Días activos consecutivos desde que se gastó el congelador; a los 7 se recarga. */
    @Column(name = "freeze_recharge_days", nullable = false)
    private int freezeRechargeDays;

    @Column(name = "freeze_used_on")
    private LocalDate freezeUsedOn;

    public Streak(Long userId) {
        this.userId = userId;
    }
}
