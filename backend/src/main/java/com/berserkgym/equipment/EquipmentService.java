package com.berserkgym.equipment;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.equipment.EquipmentDtos.*;
import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseDto;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.routine.Routine;
import com.berserkgym.routine.RoutineKind;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.user.User;
import java.time.Clock;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EquipmentService {

    private final EquipmentRepository equipment;
    private final MaintenanceRecordRepository maintenance;
    private final ExerciseRepository exercises;
    private final RoutineRepository routines;
    private final NotificationService notifications;
    private final Clock clock;

    public EquipmentService(EquipmentRepository equipment, MaintenanceRecordRepository maintenance, ExerciseRepository exercises,
                            RoutineRepository routines, NotificationService notifications, Clock clock) {
        this.equipment = equipment;
        this.maintenance = maintenance;
        this.exercises = exercises;
        this.routines = routines;
        this.notifications = notifications;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public EquipmentOverview overview() {
        Map<Long, MaintenanceRecord> open = maintenance.findOpen().stream()
                .collect(Collectors.toMap(m -> m.getEquipment().getId(), m -> m, (a, b) -> a.getStartedAt().isAfter(b.getStartedAt()) ? a : b));
        Map<Long, List<String>> exByEquipment = exercises.findAllActiveWithEquipment().stream()
                .filter(e -> e.getEquipment() != null)
                .collect(Collectors.groupingBy(e -> e.getEquipment().getId(), Collectors.mapping(Exercise::getName, Collectors.toList())));
        List<EquipmentDto> items = equipment.findAllByOrderByCodeAsc().stream()
                // Primero los que no están disponibles: son los que requieren atención.
                .sorted(Comparator.comparing((Equipment e) -> e.getStatus() == EquipmentStatus.AVAILABLE).thenComparing(Equipment::getCode))
                .map(e -> toDto(e, open.get(e.getId()), exByEquipment.getOrDefault(e.getId(), List.of())))
                .toList();
        return new EquipmentOverview(items.size(), equipment.countByStatus(EquipmentStatus.AVAILABLE),
                equipment.countByStatus(EquipmentStatus.MAINTENANCE), equipment.countByStatus(EquipmentStatus.OUT_OF_SERVICE), items);
    }

    @Transactional(readOnly = true)
    public EquipmentDto get(Long id) {
        Equipment e = find(id);
        return toDto(e, maintenance.findFirstByEquipmentIdAndClosedAtIsNullOrderByStartedAtDesc(id).orElse(null),
                exercises.findByEquipmentId(id).stream().map(Exercise::getName).toList());
    }

    @Transactional(readOnly = true)
    public List<MaintenanceDto> history(Long id) {
        return maintenance.findByEquipmentIdOrderByStartedAtDesc(id).stream().map(MaintenanceDto::of).toList();
    }

    @Transactional
    public EquipmentDto create(EquipmentRequest req) {
        if (equipment.existsByCodeIgnoreCase(req.code().trim())) {
            throw ApiException.conflict("CODE_TAKEN", "Ya existe un equipo con ese código");
        }
        Equipment e = new Equipment();
        apply(e, req);
        e.setCreatedAt(clock.instant());
        return toDto(equipment.save(e), null, List.of());
    }

    @Transactional
    public EquipmentDto update(Long id, EquipmentRequest req) {
        Equipment e = find(id);
        apply(e, req);
        return get(id);
    }

    /** RF-19: marcar "En Mantenimiento" / "Fuera de Servicio" / "Disponible". Se refleja al instante en el catálogo. */
    @Transactional
    public EquipmentDto changeStatus(Long id, StatusChangeRequest req) {
        Equipment e = find(id);
        EquipmentStatus previous = e.getStatus();
        Optional<MaintenanceRecord> open = maintenance.findFirstByEquipmentIdAndClosedAtIsNullOrderByStartedAtDesc(id);
        MaintenanceRequest m = req.maintenance();

        if (req.status() == EquipmentStatus.AVAILABLE) {
            open.ifPresent(rec -> {
                rec.setClosedAt(clock.instant());
                if (m != null) {
                    if (m.actualCost() != null) rec.setActualCost(m.actualCost());
                    if (m.paid() != null) rec.setPaid(m.paid());
                }
            });
        } else {
            MaintenanceRecord rec = open.orElseGet(() -> {
                MaintenanceRecord r = new MaintenanceRecord();
                r.setEquipment(e);
                r.setStartedAt(clock.instant());
                return r;
            });
            rec.setTargetStatus(req.status());
            if (m != null) {
                applyMaintenance(rec, m);
            }
            maintenance.save(rec);
        }
        e.setStatus(req.status());

        if (previous.isUsable() != req.status().isUsable()) {
            notifyAffectedAthletes(e);
        }
        return get(id);
    }

    @Transactional
    public MaintenanceDto updateMaintenance(Long maintenanceId, MaintenanceRequest req) {
        MaintenanceRecord rec = maintenance.findById(maintenanceId).orElseThrow(() -> ApiException.notFound("Mantenimiento"));
        applyMaintenance(rec, req);
        return MaintenanceDto.of(rec);
    }

    /** Bloque "Impacto en entrenamientos": ejercicios no disponibles y rutinas/usuarios afectados. */
    @Transactional(readOnly = true)
    public ImpactView impact() {
        List<Exercise> unavailable = exercises.findUnavailable();
        List<ExerciseDto> exDtos = unavailable.stream().map(ExerciseDto::of).toList();
        if (unavailable.isEmpty()) {
            return new ImpactView(clock.instant(), exDtos, List.of(), 0);
        }
        List<Routine> affected = routines.findContainingExercises(unavailable.stream().map(Exercise::getId).toList());
        Set<Long> users = new HashSet<>();
        List<AffectedRoutine> list = affected.stream().map(r -> {
            int count;
            String assigned = null;
            if (r.getKind() == RoutineKind.ASSIGNED && r.getAssignedTo() != null) {
                users.add(r.getAssignedTo().getId());
                assigned = r.getAssignedTo().getNickname();
                count = 1;
            } else if (r.getKind() == RoutineKind.PERSONAL) {
                users.add(r.getOwner().getId());
                count = 1;
            } else {
                count = r.getSaveCount();
            }
            return new AffectedRoutine(r.getId(), r.getName(), r.getKind(), assigned, count);
        }).sorted(Comparator.comparingInt(AffectedRoutine::users).reversed()).toList();
        return new ImpactView(clock.instant(), exDtos, list, users.size());
    }

    private void notifyAffectedAthletes(Equipment e) {
        List<Long> exerciseIds = exercises.findByEquipmentId(e.getId()).stream().map(Exercise::getId).toList();
        if (exerciseIds.isEmpty()) {
            return;
        }
        boolean available = e.getStatus().isUsable();
        Set<Long> notified = new HashSet<>();
        for (Routine r : routines.findContainingExercises(exerciseIds)) {
            User target = r.getKind() == RoutineKind.ASSIGNED ? r.getAssignedTo()
                    : r.getKind() == RoutineKind.PERSONAL ? r.getOwner() : null;
            if (target != null && notified.add(target.getId())) {
                notifications.notify(target, NotificationType.EQUIPMENT_STATUS,
                        available ? e.getCode() + " vuelve a estar disponible" : e.getCode() + " en mantenimiento",
                        available ? "Ya puedes usarla de nuevo en «" + r.getName() + "»."
                                : "Afecta a «" + r.getName() + "». Revisa la alternativa indicada en Ejercicios.", false);
            }
        }
    }

    private Equipment find(Long id) {
        return equipment.findById(id).orElseThrow(() -> ApiException.notFound("Equipo"));
    }

    private static void apply(Equipment e, EquipmentRequest req) {
        ImageDataUrls.validateReference(req.imageUrl());
        e.setCode(req.code().trim());
        e.setName(req.name().trim());
        e.setCategory(req.category().trim());
        e.setZone(req.zone());
        e.setImageUrl(req.imageUrl());
    }

    private static void applyMaintenance(MaintenanceRecord rec, MaintenanceRequest m) {
        if (m.kind() != null) rec.setKind(m.kind());
        if (m.description() != null) rec.setDescription(m.description());
        if (m.responsible() != null) rec.setResponsible(m.responsible());
        if (m.expectedReturnAt() != null) rec.setExpectedReturnAt(m.expectedReturnAt());
        if (m.estimatedCost() != null) rec.setEstimatedCost(m.estimatedCost());
        if (m.actualCost() != null) rec.setActualCost(m.actualCost());
        if (m.paid() != null) rec.setPaid(m.paid());
    }

    private static EquipmentDto toDto(Equipment e, MaintenanceRecord open, List<String> exerciseNames) {
        return new EquipmentDto(e.getId(), e.getCode(), e.getName(), e.getCategory(), e.getZone(), e.getStatus(),
                e.getImageUrl(), MaintenanceDto.of(open), exerciseNames);
    }
}
