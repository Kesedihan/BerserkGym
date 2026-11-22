package com.berserkgym.user;

import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "body_weight_logs")
@Getter
@Setter
@NoArgsConstructor
public class BodyWeightLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "weight_kg", nullable = false)
    private double weightKg;

    @Column(name = "logged_on", nullable = false)
    private LocalDate loggedOn;

    public BodyWeightLog(User user, double weightKg, LocalDate loggedOn) {
        this.user = user;
        this.weightKg = weightKg;
        this.loggedOn = loggedOn;
    }
}
