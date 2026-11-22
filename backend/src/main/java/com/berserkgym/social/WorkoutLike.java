package com.berserkgym.social;

import com.berserkgym.user.User;
import com.berserkgym.workout.WorkoutSession;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "workout_likes")
@Getter
@Setter
@NoArgsConstructor
public class WorkoutLike {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "session_id")
    private WorkoutSession session;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public WorkoutLike(WorkoutSession session, User user, Instant createdAt) {
        this.session = session;
        this.user = user;
        this.createdAt = createdAt;
    }
}
