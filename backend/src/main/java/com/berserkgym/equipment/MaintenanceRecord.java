package com.berserkgym.equipment;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "maintenance_records")
@Getter
@Setter
@NoArgsConstructor
public class MaintenanceRecord {

    public enum Kind { CORRECTIVE, PREVENTIVE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipment_id")
    private Equipment equipment;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Kind kind = Kind.CORRECTIVE;

    /** Estado que se aplicó al equipo al abrir el registro (MAINTENANCE u OUT_OF_SERVICE). */
    @Enumerated(EnumType.STRING)
    @Column(name = "target_status", nullable = false)
    private EquipmentStatus targetStatus = EquipmentStatus.MAINTENANCE;

    private String description;

    private String responsible;

    @Column(name = "started_at", nullable = false)
    private Instant startedAt = Instant.now();

    @Column(name = "expected_return_at")
    private Instant expectedReturnAt;

    @Column(name = "closed_at")
    private Instant closedAt;

    @Column(name = "estimated_cost")
    private BigDecimal estimatedCost;

    @Column(name = "actual_cost")
    private BigDecimal actualCost;

    @Column(nullable = false)
    private boolean paid;

    public boolean isOpen() {
        return closedAt == null;
    }

    /** Coste a imputar en finanzas: el real si existe, si no el estimado. */
    public BigDecimal effectiveCost() {
        return actualCost != null ? actualCost : estimatedCost != null ? estimatedCost : BigDecimal.ZERO;
    }
}
