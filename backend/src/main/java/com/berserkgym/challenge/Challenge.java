package com.berserkgym.challenge;

import com.berserkgym.exercise.Exercise;
import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "challenges")
@Getter
@Setter
@NoArgsConstructor
public class Challenge {

    public enum ChallengeVisibility { PUBLIC, FRIENDS }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    private String description;

    @Enumerated(EnumType.STRING)
    @Column(name = "goal_type", nullable = false)
    private GoalType goalType;

    @Column(name = "target_value")
    private Double targetValue;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private ChallengeVisibility visibility = ChallengeVisibility.PUBLIC;

    /** Oficial = creado por administración (pestaña "Oficiales"). */
    @Column(nullable = false)
    private boolean official;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "creator_id")
    private User creator;

    /** Ejercicio elegido para retos de peso máximo; puede ser null en retos antiguos. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exercise_id")
    private Exercise exercise;

    @Column(name = "xp_reward", nullable = false)
    private int xpReward;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    /** Solo retos colectivos: momento en que la barra compartida llegó a la meta. */
    @Column(name = "completed_at")
    private Instant completedAt;

    @Column(name = "placement_rewards_granted", nullable = false)
    private boolean placementRewardsGranted;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public boolean isActiveOn(LocalDate day) {
        return !day.isBefore(startDate) && !day.isAfter(endDate);
    }
}
