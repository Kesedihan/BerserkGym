package com.berserkgym.gamification;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "muscle_progress")
@Getter
@Setter
@NoArgsConstructor
public class MuscleProgress {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(name = "muscle_group", nullable = false)
    private MuscleGroup muscleGroup;

    @Column(name = "total_volume_kg", nullable = false)
    private double totalVolumeKg;

    @Column(name = "best_one_rm", nullable = false)
    private double bestOneRm;

    @Column(name = "best_relative_strength", nullable = false)
    private double bestRelativeStrength;

    @Column(nullable = false)
    private int level = 1;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    public MuscleProgress(User user, MuscleGroup muscleGroup) {
        this.user = user;
        this.muscleGroup = muscleGroup;
    }
}
