package com.berserkgym.admin;

import com.berserkgym.user.User;
import jakarta.persistence.*;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** RF-16: nota tipo post-it del tablero de administración. */
@Entity
@Table(name = "quick_notes")
@Getter
@Setter
@NoArgsConstructor
public class QuickNote {

    public enum Color { YELLOW, PINK, RED, GREEN, BLUE, GRAY }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    private String body;

    /** Etiqueta libre: MANTENIMIENTO, STAFF, FINANZAS, MEJORA... */
    @Column(nullable = false)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Color color = Color.YELLOW;

    @Column(nullable = false)
    private boolean pinned;

    @Column(nullable = false)
    private boolean done;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "author_id")
    private User author;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();
}
