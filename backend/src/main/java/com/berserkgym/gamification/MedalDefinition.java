package com.berserkgym.gamification;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "medal_definitions")
@Getter
@Setter
@NoArgsConstructor
public class MedalDefinition {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String name;

    @Column(nullable = false, length = 300)
    private String description;

    @Column(nullable = false, length = 24)
    private String icon;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 24)
    private MedalMetric metric;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "metric_definition_id")
    private MedalMetricDefinition metricDefinition;

    @Column(nullable = false)
    private double target;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
