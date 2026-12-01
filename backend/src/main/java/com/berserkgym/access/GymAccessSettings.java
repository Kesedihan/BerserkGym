package com.berserkgym.access;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "gym_access_settings")
@Getter
@Setter
@NoArgsConstructor
public class GymAccessSettings {

    public static final long DEFAULT_VENUE_ID = 1L;

    @Id
    private Long id = DEFAULT_VENUE_ID;

    @Enumerated(EnumType.STRING)
    @Column(name = "access_mode", nullable = false, length = 20)
    private AccessMode accessMode = AccessMode.PERSONAL_USER;

    @Column(name = "static_qr_version", nullable = false)
    private int staticQrVersion = 1;

    @Column(name = "static_qr_updated_at", nullable = false)
    private Instant staticQrUpdatedAt = Instant.now();

    @Column(name = "stories_enabled", nullable = false)
    private boolean storiesEnabled = true;
}
