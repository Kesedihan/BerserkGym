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

    /** Días de descanso restantes en la semana actual, de lunes a domingo. */
    @Column(name = "rest_days_available", nullable = false)
    private int restDaysAvailable = StreakService.REST_DAYS_PER_WEEK;

    @Column(name = "rest_week_start")
    private LocalDate restWeekStart;

    public Streak(Long userId) {
        this.userId = userId;
    }
}
