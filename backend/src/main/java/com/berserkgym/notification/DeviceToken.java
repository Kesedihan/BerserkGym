package com.berserkgym.notification;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Token de notificaciones push de un dispositivo (Android/iOS vía Capacitor, o web). */
@Entity
@Table(name = "device_tokens")
@Getter
@Setter
@NoArgsConstructor
public class DeviceToken {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(unique = true)
    private String token;

    @Column(nullable = false)
    private String platform;

    @Column(name = "web_push_endpoint", columnDefinition = "TEXT")
    private String webPushEndpoint;

    @Column(name = "web_push_p256dh", length = 200)
    private String webPushP256dh;

    @Column(name = "web_push_auth", length = 100)
    private String webPushAuth;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt = Instant.now();
}
