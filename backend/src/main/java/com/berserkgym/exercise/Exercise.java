package com.berserkgym.exercise;

import com.berserkgym.equipment.Equipment;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "exercises")
@Getter
@Setter
@NoArgsConstructor
public class Exercise {

    /** Levantamientos que suman en "El muro de fuerza" (banca + sentadilla + peso muerto). */
    public enum LiftKey { BENCH, SQUAT, DEADLIFT }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "muscle_group", nullable = false)
    private MuscleGroup muscleGroup;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Mechanic mechanic;

    /** Tipo de equipamiento mostrado al usuario: "Barra libre", "Polea doble"... */
    @Column(name = "equipment_type", nullable = false)
    private String equipmentType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "equipment_id")
    private Equipment equipment;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "alternative_id")
    private Exercise alternative;

    @Enumerated(EnumType.STRING)
    @Column(name = "lift_key")
    private LiftKey liftKey;

    private String description;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "image_urls", columnDefinition = "TEXT")
    private String imageUrls;

    @Column(name = "source_id", length = 100)
    private String sourceId;

    @Column(name = "body_part", length = 80)
    private String bodyPart;

    @Column(length = 80)
    private String target;

    @Column(name = "secondary_muscles", columnDefinition = "TEXT")
    private String secondaryMuscles;

    @Column(name = "instructions_es", columnDefinition = "TEXT")
    private String instructionsEs;

    @Column(name = "video_url", length = 2048)
    private String videoUrl;

    @Column(name = "video_path", length = 500)
    private String videoPath;

    @Column(nullable = false)
    private boolean rankable = true;

    @Column(nullable = false)
    private boolean active = true;

    public boolean isBodyweight() {
        return "Peso corporal".equalsIgnoreCase(equipmentType) || "body weight".equalsIgnoreCase(equipmentType);
    }

    public boolean isAvailable() {
        return equipment == null || equipment.getStatus().isUsable();
    }
}
