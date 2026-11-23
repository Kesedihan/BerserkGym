package com.berserkgym.equipment;

import com.berserkgym.exercise.ExerciseDto;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.routine.RoutineKind;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class EquipmentDtos {

    private EquipmentDtos() {}

    public record MaintenanceDto(Long id, MaintenanceRecord.Kind kind, EquipmentStatus targetStatus, String description,
                                 String responsible, Instant startedAt, Instant expectedReturnAt, Instant closedAt,
                                 BigDecimal estimatedCost, BigDecimal actualCost, boolean paid) {
        public static MaintenanceDto of(MaintenanceRecord m) {
            return m == null ? null : new MaintenanceDto(m.getId(), m.getKind(), m.getTargetStatus(), m.getDescription(),
                    m.getResponsible(), m.getStartedAt(), m.getExpectedReturnAt(), m.getClosedAt(), m.getEstimatedCost(),
                    m.getActualCost(), m.isPaid());
        }
    }

    public record EquipmentDto(Long id, String code, String name, String category, String zone, EquipmentStatus status,
                               String imageUrl, MaintenanceDto openMaintenance, List<String> exercises) {}

    public record EquipmentOverview(long total, long available, long maintenance, long outOfService, List<EquipmentDto> items) {}

    public record EquipmentRequest(@NotBlank @Size(max = 30) String code, @NotBlank @Size(max = 100) String name,
                                   @NotBlank @Size(max = 60) String category, @Size(max = 80) String zone,
                                   @Size(max = ImageDataUrls.MAX_DATA_URL_CHARS) String imageUrl) {}

    public record MaintenanceRequest(MaintenanceRecord.Kind kind, @Size(max = 2000) String description,
                                     @Size(max = 120) String responsible, Instant expectedReturnAt,
                                     @DecimalMin("0") BigDecimal estimatedCost, @DecimalMin("0") BigDecimal actualCost,
                                     Boolean paid) {}

    /** Cambiar a MAINTENANCE/OUT_OF_SERVICE abre un registro; volver a AVAILABLE lo cierra. */
    public record StatusChangeRequest(@NotNull EquipmentStatus status, @Valid MaintenanceRequest maintenance) {}

    public record AffectedRoutine(Long id, String name, RoutineKind kind, String assignedTo, int users) {}

    public record ImpactView(Instant updatedAt, List<ExerciseDto> unavailableExercises, List<AffectedRoutine> affectedRoutines,
                             int affectedUsers) {}
}
