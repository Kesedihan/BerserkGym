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

    @Column(nullable = false)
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

    @Column(name = "image_url")
    private String imageUrl;

    @Column(nullable = false)
    private boolean active = true;

    public boolean isAvailable() {
        return equipment == null || equipment.getStatus().isUsable();
    }
}
