package com.berserkgym.routine;

import com.berserkgym.common.ApiException;
import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.routine.RoutineDtos.*;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSessionRepository;
import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RoutineService {

    public enum TemplateSource { ALL, ADMIN, COMMUNITY }

    private final RoutineRepository routines;
    private final TrainingPlanRepository plans;
    private final ExerciseRepository exercises;
    private final UserRepository users;
    private final WorkoutSessionRepository sessions;
    private final NotificationService notifications;
    private final Clock clock;

    public RoutineService(RoutineRepository routines, TrainingPlanRepository plans, ExerciseRepository exercises,
                          UserRepository users, WorkoutSessionRepository sessions, NotificationService notifications,
                          Clock clock) {
        this.routines = routines;
        this.plans = plans;
        this.exercises = exercises;
        this.users = users;
        this.sessions = sessions;
        this.notifications = notifications;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ atleta

    @Transactional(readOnly = true)
    public List<RoutineSummary> mine(Long userId) {
        return routines.findByOwnerIdAndKindOrderByUpdatedAtDesc(userId, RoutineKind.PERSONAL).stream()
                .map(RoutineSummary::of).toList();
    }

    @Transactional(readOnly = true)
    public List<RoutineSummary> templates(Long userId, TemplateSource source) {
        List<Routine> admin = source == TemplateSource.COMMUNITY ? List.of()
                : routines.findByKindAndDraftFalseOrderByCreatedAtDesc(RoutineKind.TEMPLATE);
        List<Routine> community = source == TemplateSource.ADMIN ? List.of() : routines.findCommunityTemplates();
        return java.util.stream.Stream.concat(admin.stream(), community.stream())
                .map(RoutineSummary::publicTemplateOf).toList();
    }

    /** RF-06: tarjetas de "Entrenamientos predeterminados" en Inicio. */
    @Transactional(readOnly = true)
    public List<RoutineSummary> featured() {
        return routines.findByKindAndFeaturedTrueAndDraftFalseOrderByCreatedAtDesc(RoutineKind.TEMPLATE).stream()
                .map(RoutineSummary::of).toList();
    }

    @Transactional(readOnly = true)
    public RoutineDetail get(AuthUser me, Long id) {
        Routine r = find(id);
        if (!canView(me, r)) {
            throw ApiException.forbidden("No puedes ver esta rutina");
        }
        return RoutineDetail.of(r);
    }

    @Transactional
    public RoutineDetail createPersonal(Long userId, RoutineRequest req) {
        Routine r = new Routine();
        r.setOwner(users.getReferenceById(userId));
        r.setKind(RoutineKind.PERSONAL);
        r.setCreatedAt(clock.instant());
        applyBase(r, req);
        return RoutineDetail.of(routines.save(r));
    }

    @Transactional
    public RoutineDetail updatePersonal(AuthUser me, Long id, RoutineRequest req) {
        Routine r = find(id);
        if (r.getKind() != RoutineKind.PERSONAL || !r.getOwner().getId().equals(me.id())) {
            throw ApiException.forbidden("Solo puedes editar tus propias rutinas");
        }
        applyBase(r, req);
        return RoutineDetail.of(r);
    }

    @Transactional
    public RoutineDetail updatePersonalSchedule(Long userId, Long id, List<DayOfWeek> scheduleDays) {
        Routine r = find(id);
        if (r.getKind() != RoutineKind.PERSONAL || !r.getOwner().getId().equals(userId)) {
            throw ApiException.forbidden("Solo puedes programar tus propias rutinas");
        }
        r.setScheduleDaysList(scheduleDays);
        r.setUpdatedAt(clock.instant());
        return RoutineDetail.of(r);
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        Routine r = find(id);
        boolean own = r.getKind() == RoutineKind.PERSONAL && r.getOwner().getId().equals(me.id());
        if (!own && !me.isAdmin()) {
            throw ApiException.forbidden("No puedes eliminar esta rutina");
        }
        routines.delete(r);
    }

    /** "Guardar" una plantilla = clonarla en Mis Rutinas (RF-07). */
    @Transactional
    public RoutineDetail saveToMine(AuthUser me, Long id) {
        Routine src = find(id);
        if (!canView(me, src)) {
            throw ApiException.forbidden("No puedes guardar esta rutina");
        }
        Routine copy = new Routine();
        copy.setOwner(users.getReferenceById(me.id()));
        copy.setKind(RoutineKind.PERSONAL);
        copy.setVisibility(Visibility.PRIVATE);
        copy.setName(src.getName());
        copy.setDescription(src.getDescription());
        copy.setObjective(src.getObjective());
        copy.setCategory(src.getCategory());
        copy.setLevel(src.getLevel());
        copy.setDurationMin(src.getDurationMin());
        copy.setImageUrl(src.getImageUrl());
        copy.setSourceRoutine(src);
        copy.setCreatedAt(clock.instant());
        copy.setUpdatedAt(clock.instant());
        copy.replaceExercises(src.effectiveExercises().stream().map(RoutineExercise::copy).toList());
        src.setSaveCount(src.getSaveCount() + 1);
        return RoutineDetail.of(routines.save(copy));
    }

    /** Pestaña "Entrenador": plan activo, rutinas asignadas y la sesión de hoy. */
    @Transactional(readOnly = true)
    public CoachView coachView(Long userId) {
        List<Routine> assigned = routines.findByAssignedToIdAndKindAndDraftFalseOrderByCreatedAtDesc(userId, RoutineKind.ASSIGNED);
        TrainingPlan plan = plans.findFirstByAthleteIdAndActiveTrueOrderByStartDateDesc(userId).orElse(null);
        LocalDate today = LocalDate.now(clock);
        DayOfWeek dow = today.getDayOfWeek();

        Routine todayRoutine = assigned.stream()
                .filter(r -> r.scheduleDaysList().contains(dow)).findFirst()
                .orElseGet(() -> nextScheduled(assigned, dow));
        String latestNote = assigned.stream().filter(r -> r.getCoachNote() != null && !r.getCoachNote().isBlank())
                .findFirst().map(Routine::getCoachNote).orElse(null);
        User coach = plan != null ? plan.getCoach() : assigned.isEmpty() ? null : assigned.get(0).getOwner();

        return new CoachView(plan == null ? null : planDto(plan),
                assigned.stream().map(RoutineSummary::of).toList(),
                assigned.stream().map(RoutineDetail::of).toList(),
                todayRoutine == null ? null : RoutineDetail.of(todayRoutine), dow, latestNote, UserSummary.of(coach));
    }

    private Routine nextScheduled(List<Routine> assigned, DayOfWeek from) {
        for (int i = 1; i <= 7; i++) {
            DayOfWeek d = from.plus(i);
            for (Routine r : assigned) {
                if (r.scheduleDaysList().contains(d)) {
                    return r;
                }
            }
        }
        return assigned.isEmpty() ? null : assigned.get(0);
    }

    // ------------------------------------------------------------------ administración

    @Transactional(readOnly = true)
    public List<RoutineSummary> adminList(RoutineKind kind, Long assignedToId) {
        List<Routine> list = assignedToId != null
                ? routines.findByAssignedToIdAndKindAndDraftFalseOrderByCreatedAtDesc(assignedToId, RoutineKind.ASSIGNED)
                : routines.findByKindOrderByUpdatedAtDesc(kind == null ? RoutineKind.TEMPLATE : kind);
        return list.stream().map(RoutineSummary::of).toList();
    }

    /** RF-19 / HU-13: crear plantilla del gimnasio o rutina asignada a un atleta. */
    @Transactional
    public RoutineDetail adminCreate(Long adminId, RoutineRequest req) {
        Routine r = new Routine();
        r.setOwner(users.getReferenceById(adminId));
        r.setCreatedAt(clock.instant());
        applyAdmin(r, req);
        routines.save(r);
        notifyAssignment(r, true);
        return RoutineDetail.of(r);
    }

    @Transactional
    public RoutineDetail assignExisting(Long coachId, Long sourceId, RoutineAssignmentRequest req) {
        Routine source = find(sourceId);
        if (source.isDraft()) {
            throw ApiException.badRequest("ROUTINE_NOT_PUBLISHED", "Publica la rutina antes de asignarla a un atleta");
        }
        if (source.getKind() == RoutineKind.PERSONAL) {
            throw ApiException.badRequest("INVALID_ROUTINE_SOURCE", "Solo se pueden reutilizar plantillas o rutinas del entrenador");
        }

        User athlete = findAthlete(req.assignedToId());
        Routine assignment = new Routine();
        assignment.setOwner(users.getReferenceById(coachId));
        assignment.setName(source.getName());
        assignment.setDescription(source.getDescription());
        assignment.setObjective(source.getObjective());
        assignment.setCategory(source.getCategory());
        assignment.setLevel(source.getLevel());
        assignment.setDurationMin(source.getDurationMin());
        assignment.setImageUrl(source.getImageUrl());
        assignment.setKind(RoutineKind.ASSIGNED);
        assignment.setVisibility(Visibility.PRIVATE);
        assignment.setFeatured(false);
        assignment.setDraft(false);
        assignment.setAssignedTo(athlete);
        assignment.setSourceRoutine(source.getSourceRoutine() == null ? source : source.getSourceRoutine());
        assignment.setCoachNote(req.coachNote());
        assignment.setScheduleDaysList(req.scheduleDays());
        assignment.setCreatedAt(clock.instant());
        assignment.setUpdatedAt(clock.instant());

        if (req.planId() != null) {
            TrainingPlan plan = plans.findById(req.planId())
                    .filter(candidate -> candidate.getAthlete().getId().equals(athlete.getId()))
                    .orElseThrow(() -> ApiException.notFound("Plan del atleta"));
            assignment.setPlan(plan);
        }
        routines.save(assignment);
        notifyAssignment(assignment, true);
        return RoutineDetail.of(assignment);
    }

    @Transactional
    public RoutineDetail adminUpdate(Long id, RoutineRequest req) {
        Routine r = find(id);
        boolean wasDraft = r.isDraft();
        applyAdmin(r, req);
        notifyAssignment(r, wasDraft);
        return RoutineDetail.of(r);
    }

    private void notifyAssignment(Routine r, boolean firstPublication) {
        if (r.getKind() == RoutineKind.ASSIGNED && !r.isDraft() && firstPublication && r.getAssignedTo() != null) {
            notifications.notify(r.getAssignedTo(), NotificationType.ROUTINE_ASSIGNED, "Nueva rutina de tu entrenador",
                    "«" + r.getName() + "» ya está en tu pestaña Entrenador.");
        }
    }

    @Transactional
    public PlanDto createPlan(Long adminId, PlanRequest req) {
        if (req.endDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("INVALID_DATES", "La fecha de fin debe ser posterior al inicio");
        }
        User athlete = findAthlete(req.athleteId());
        plans.findFirstByAthleteIdAndActiveTrueOrderByStartDateDesc(athlete.getId()).ifPresent(p -> p.setActive(false));
        TrainingPlan p = new TrainingPlan();
        p.setAthlete(athlete);
        p.setCoach(users.getReferenceById(adminId));
        p.setName(req.name().trim());
        p.setObjective(req.objective());
        p.setStartDate(req.startDate());
        p.setEndDate(req.endDate());
        p.setSessionsPerWeek(req.sessionsPerWeek());
        p.setCreatedAt(clock.instant());
        return planDto(plans.save(p));
    }

    @Transactional(readOnly = true)
    public List<PlanDto> plansOf(Long athleteId) {
        return plans.findByAthleteIdOrderByStartDateDesc(athleteId).stream().map(this::planDto).toList();
    }

    public PlanDto planDto(TrainingPlan p) {
        LocalDate today = LocalDate.now(clock);
        int totalWeeks = (int) Math.max(1, Math.ceil((ChronoUnit.DAYS.between(p.getStartDate(), p.getEndDate()) + 1) / 7.0));
        int currentWeek = today.isBefore(p.getStartDate()) ? 0
                : (int) Math.min(totalWeeks, ChronoUnit.DAYS.between(p.getStartDate(), today) / 7 + 1);
        ZoneId zone = clock.getZone();
        long done = sessions.countPlanSessions(p.getAthlete().getId(), p.getId(),
                p.getStartDate().atStartOfDay(zone).toInstant(), p.getEndDate().plusDays(1).atStartOfDay(zone).toInstant());
        return new PlanDto(p.getId(), p.getName(), p.getObjective(), UserSummary.of(p.getAthlete()), UserSummary.of(p.getCoach()),
                p.getStartDate(), p.getEndDate(), p.getSessionsPerWeek(), totalWeeks, currentWeek, done,
                totalWeeks * p.getSessionsPerWeek(), p.isActive());
    }

    // ------------------------------------------------------------------ helpers

    private Routine find(Long id) {
        return routines.findById(id).orElseThrow(() -> ApiException.notFound("Rutina"));
    }

    private User findAthlete(Long id) {
        return users.findById(id)
                .filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Atleta"));
    }

    private boolean canView(AuthUser me, Routine r) {
        if (me.isAdmin() || r.getOwner().getId().equals(me.id())) {
            return true;
        }
        if (me.isTrainer() && (r.getKind() == RoutineKind.TEMPLATE || r.getKind() == RoutineKind.ASSIGNED)) {
            return true;
        }
        return switch (r.getKind()) {
            case TEMPLATE -> !r.isDraft();
            case PERSONAL -> r.getVisibility() == Visibility.PUBLIC;
            case ASSIGNED -> !r.isDraft() && r.getAssignedTo() != null && r.getAssignedTo().getId().equals(me.id());
        };
    }

    private void applyBase(Routine r, RoutineRequest req) {
        r.setName(req.name().trim());
        r.setDescription(req.description());
        r.setObjective(req.objective());
        r.setCategory(req.category());
        r.setLevel(req.level() == null ? Level.ALL : req.level());
        r.setImageUrl(req.imageUrl());
        r.setVisibility(req.visibility() == null ? Visibility.PRIVATE : req.visibility());
        r.setUpdatedAt(clock.instant());

        Map<Long, Exercise> byId = exercises.findAllById(req.exercises().stream().map(RoutineExerciseRequest::exerciseId).toList())
                .stream().collect(Collectors.toMap(Exercise::getId, Function.identity()));
        List<RoutineExercise> items = req.exercises().stream().map(x -> {
            Exercise e = byId.get(x.exerciseId());
            if (e == null) {
                throw ApiException.badRequest("UNKNOWN_EXERCISE", "Ejercicio " + x.exerciseId() + " no existe");
            }
            RoutineExercise re = new RoutineExercise();
            re.setExercise(e);
            re.setSets(x.sets());
            re.setReps(x.reps());
            re.setWeightKg(x.weightKg());
            re.setRestSec(x.restSec());
            re.setNote(x.note());
            List<com.berserkgym.workout.SetType> setTypes = x.setTypes();
            if (setTypes == null) {
                setTypes = java.util.Collections.nCopies(x.sets(), com.berserkgym.workout.SetType.NORMAL);
            } else if (setTypes.isEmpty() || setTypes.size() != x.sets()) {
                throw ApiException.badRequest("INVALID_SET_TYPES", "El tipo de cada serie debe coincidir con la cantidad de series");
            }
            re.replaceSetTypes(setTypes);
            return re;
        }).toList();
        r.replaceExercises(items);
        r.setDurationMin(req.durationMin() != null ? req.durationMin() : estimateMinutes(items));
    }

    private void applyAdmin(Routine r, RoutineRequest req) {
        applyBase(r, req);
        RoutineKind kind = req.kind() == null ? RoutineKind.TEMPLATE : req.kind();
        if (kind == RoutineKind.PERSONAL) {
            throw ApiException.badRequest("INVALID_KIND", "Administración crea plantillas o rutinas asignadas");
        }
        r.setKind(kind);
        r.setDraft(Boolean.TRUE.equals(req.draft()));
        r.setFeatured(kind == RoutineKind.TEMPLATE && Boolean.TRUE.equals(req.featured()));
        r.setCoachNote(req.coachNote());
        if (kind == RoutineKind.ASSIGNED) {
            if (req.assignedToId() == null) {
                throw ApiException.badRequest("ATHLETE_REQUIRED", "Indica a qué atleta se asigna la rutina");
            }
            r.setAssignedTo(findAthlete(req.assignedToId()));
            r.setPlan(req.planId() == null ? null
                    : plans.findById(req.planId()).orElseThrow(() -> ApiException.notFound("Plan")));
            r.setScheduleDaysList(req.scheduleDays());
            r.setVisibility(Visibility.PRIVATE);
        } else {
            r.setAssignedTo(null);
            r.setPlan(null);
            r.setScheduleDaysList(null);
            r.setVisibility(Visibility.PUBLIC);
        }
    }

    /** Estimación: ~40 s por serie + descanso indicado (90 s por defecto). */
    private static int estimateMinutes(List<RoutineExercise> items) {
        int seconds = items.stream().mapToInt(i -> i.getSets() * (40 + (i.getRestSec() == null ? 90 : i.getRestSec()))).sum();
        return Math.max(10, (int) Math.round(seconds / 60.0 / 5) * 5);
    }

    static Comparator<Routine> byUpdated() {
        return Comparator.comparing(Routine::getUpdatedAt).reversed();
    }
}
