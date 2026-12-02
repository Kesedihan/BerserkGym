package com.berserkgym.notification;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "push_delivery_attempts", uniqueConstraints = {
        @UniqueConstraint(name = "ux_push_delivery_attempts_delivery_number",
                columnNames = {"delivery_id", "attempt_number"})
})
@Getter
@Setter
@NoArgsConstructor
public class PushDeliveryAttempt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "delivery_id", nullable = false, length = 36)
    private String deliveryId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private NotificationType type;

    @Column(name = "attempt_number", nullable = false)
    private int attemptNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private PushDeliveryResult.Status status;

    @Column(name = "attempted_at", nullable = false)
    private Instant attemptedAt;

    @Column(name = "completed_at", nullable = false)
    private Instant completedAt;
}
