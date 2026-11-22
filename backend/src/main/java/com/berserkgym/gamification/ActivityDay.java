package com.berserkgym.gamification;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.LocalDate;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "activity_days")
@Getter
@Setter
@NoArgsConstructor
public class ActivityDay {

    public enum Source { ACCESS, WORKOUT }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "activity_date", nullable = false)
    private LocalDate activityDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Source source;

    public ActivityDay(User user, LocalDate activityDate, Source source) {
        this.user = user;
        this.activityDate = activityDate;
        this.source = source;
    }
}
