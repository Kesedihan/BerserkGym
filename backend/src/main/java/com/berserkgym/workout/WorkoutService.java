package com.berserkgym.workout;

import com.berserkgym.challenge.ChallengeService;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.exercise.Exercise;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.gamification.ActivityDay;
import com.berserkgym.gamification.RankRules;
import com.berserkgym.gamification.RankService;
import com.berserkgym.gamification.RankService.RankUp;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.gamification.StreakService.StreakView;
import com.berserkgym.gamification.XpService;
import com.berserkgym.gamification.XpService.LevelInfo;
import com.berserkgym.routine.Routine;
import com.berserkgym.routine.RoutineKind;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.routine.Visibility;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.workout.WorkoutDtos.*;
import java.time.*;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * CU-02: registrar entrenamiento. En una sola transacción guarda la sesión y actualiza rangos musculares,
 * racha, XP, retos y feed (el feed se lee directamente de las sesiones).
 */
@Service
public class WorkoutService {

    private final WorkoutSessionRepository sessions;
    private final WorkoutSetRepository sets;
    private final ExerciseRepository exercises;
    private final RoutineRepository routines;
    private final UserRepository users;
    private final RankService ranks;
    private final StreakService streaks;
    private final XpService xp;
    private final ChallengeService challenges;
    private final Clock clock;
    private final JsonMapper objectMapper;

    public WorkoutService(WorkoutSessionRepository sessions, WorkoutSetRepository sets, ExerciseRepository exercises,
                          RoutineRepository routines, UserRepository users, RankService ranks, StreakService streaks,
                          XpService xp, ChallengeService challenges, Clock clock, JsonMapper objectMapper) {
        this.sessions = sessions;
        this.sets = sets;
        this.exercises = exercises;
        this.routines = routines;
        this.users = users;
        this.ranks = ranks;
        this.streaks = streaks;
        this.xp = xp;
        this.challenges = challenges;
        this.clock = clock;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public WorkoutCompleted complete(Long userId, CompleteWorkoutRequest req) {
        if (req.clientMutationId() != null) {
            Optional<WorkoutCompleted> prior = completion(userId, req.clientMutationId());
            if (prior.isPresent()) return prior.get();
        }
        User user = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario"));
        Instant now = clock.instant();
        Instant finished = req.finishedAt() != null ? req.finishedAt() : now;
        if (finished.isAfter(now.plus(Duration.ofMinutes(5)))) {
            throw ApiException.badRequest("INVALID_DATES", "El entrenamiento no puede terminar en el futuro");
        }
        int fallbackMinutes = req.durationMin() != null ? req.durationMin() : 45;
        Instant started = req.startedAt() != null ? req.startedAt() : finished.minus(Duration.ofMinutes(fallbackMinutes));
        if (!started.isBefore(finished)) {
            throw ApiException.badRequest("INVALID_DATES", "La hora de inicio debe ser anterior a la de fin");
        }
        int duration = req.durationMin() != null ? req.durationMin()
                : (int) Math.max(1, Duration.between(started, finished).toMinutes());

        Routine routine = null;
        if (req.routineId() != null) {
            routine = routines.findById(req.routineId()).orElseThrow(() -> ApiException.notFound("Rutina"));
            boolean privateOfOther = routine.getKind() == RoutineKind.PERSONAL
                    && routine.getVisibility() == Visibility.PRIVATE && !routine.getOwner().getId().equals(userId);
            if (privateOfOther) {
                throw ApiException.forbidden("No puedes usar esta rutina");
            }
        }

        Set<Long> exerciseIds = req.sets().stream().map(SetRequest::exerciseId).collect(Collectors.toSet());
        Map<Long, Exercise> byId = exercises.findAllById(exerciseIds).stream()
                .collect(Collectors.toMap(Exercise::getId, Function.identity()));
        if (byId.size() != exerciseIds.size()) {
            throw ApiException.badRequest("UNKNOWN_EXERCISE", "Algún ejercicio no existe");
        }
        // Mejores marcas previas (antes de guardar) para detectar récords personales.
        Map<Long, Double> previousMax = sets.maxWeightsByExercises(userId, exerciseIds).stream()
                .collect(Collectors.toMap(row -> ((Number) row[0]).longValue(),
                        row -> ((Number) row[1]).doubleValue()));

        ZoneId zone = clock.getZone();
        LocalDate day = LocalDate.ofInstant(finished, zone);
        boolean firstWorkoutOfDay = sessions.countByUserIdAndFinishedAtGreaterThanEqualAndFinishedAtLessThan(userId,
                day.atStartOfDay(zone).toInstant(), day.plusDays(1).atStartOfDay(zone).toInstant()) == 0;

        WorkoutSession session = new WorkoutSession();
        session.setUser(user);
        session.setRoutine(routine);
        session.setTitle(req.title() != null && !req.title().isBlank() ? req.title().trim()
                : routine != null ? routine.getName() : "Entrenamiento libre");
        session.setNote(req.note());
        List<String> photos = req.images() == null ? List.of() : req.images();
        photos.forEach(photo -> ImageDataUrls.validateUpload(photo, ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES,
                ImageDataUrls.MAX_WORKOUT_DATA_URL_CHARS));
        session.setPhotos(String.join("\n", photos));
        session.setStartedAt(started);
        session.setFinishedAt(finished);
        session.setDurationMin(duration);
        session.setClientMutationId(req.clientMutationId());

        Map<Long, Integer> setCounter = new HashMap<>();
        Map<MuscleGroup, Double> volumeByMuscle = new EnumMap<>(MuscleGroup.class);
        Map<MuscleGroup, Double> best1RmByMuscle = new EnumMap<>(MuscleGroup.class);
        Map<Long, Double> sessionMax = new HashMap<>();
        double totalVolume = 0;

        for (SetRequest s : req.sets()) {
            Exercise e = byId.get(s.exerciseId());
            int number = s.setNumber() != null ? s.setNumber() : setCounter.merge(e.getId(), 1, Integer::sum);
            WorkoutSet ws = new WorkoutSet();
            ws.setExercise(e);
            ws.setSetNumber(number);
            ws.setReps(s.reps());
            ws.setSetType(s.setType() == null ? SetType.NORMAL : s.setType());
            double weightKg = s.weightKg();
            if (weightKg == 0 && e.isBodyweight() && user.getWeightKg() != null) {
                weightKg = user.getWeightKg();
            }
            ws.setWeightKg(weightKg);
            session.addSet(ws);

            double vol = ws.volume();
            double oneRm = RankRules.estimatedOneRm(weightKg, s.reps());
            totalVolume += vol;
            if (e.isRankable()) {
                volumeByMuscle.merge(e.getMuscleGroup(), vol, Double::sum);
                best1RmByMuscle.merge(e.getMuscleGroup(), oneRm, Math::max);
            }
            if (s.reps() > 0) {
                sessionMax.merge(e.getId(), weightKg, Math::max);
            }
        }

        PersonalRecord pr = sessionMax.entrySet().stream()
                .filter(en -> previousMax.get(en.getKey()) != null && en.getValue() > previousMax.get(en.getKey()))
                .max(Map.Entry.comparingByValue())
                .map(en -> new PersonalRecord(en.getKey(), byId.get(en.getKey()).getName(), en.getValue(), previousMax.get(en.getKey())))
                .orElse(null);

        session.setTotalVolumeKg(Math.round(totalVolume * 10) / 10.0);
        session.setExerciseCount(exerciseIds.size());
        if (pr != null) {
            session.setPrExercise(byId.get(pr.exerciseId()));
            session.setPrWeightKg(pr.weightKg());
        }
        sessions.saveAndFlush(session);
        if (routine != null) {
            routine.setLastPerformedAt(finished);
        }

        int levelBefore = RankRules.globalLevel(user.getXp());
        List<RankUp> rankUps = ranks.apply(user, volumeByMuscle, best1RmByMuscle);
        StreakView streak = streaks.recordActivity(user, day, ActivityDay.Source.WORKOUT);
        int levelsGained = rankUps.stream().mapToInt(r -> r.to() - r.from()).sum();
        int gained = RankRules.workoutXp(totalVolume, levelsGained, pr != null);
        xp.add(user, gained);
        int xpBeforeChallenges = user.getXp();
        List<String> completed = challenges.onWorkout(user, day, totalVolume, sessionMax, firstWorkoutOfDay, streak.current());
        gained += user.getXp() - xpBeforeChallenges;

        LevelInfo level = LevelInfo.of(user.getXp());
        WorkoutCompleted result = new WorkoutCompleted(session.getId(), session.getTotalVolumeKg(), duration, gained, level,
                level.level() > levelBefore, streak, rankUps, pr, completed);
        session.setCompletionResult(serializeCompletion(result));
        sessions.saveAndFlush(session);
        return result;
    }

    @Transactional(readOnly = true)
    public Optional<WorkoutCompleted> completion(Long userId, UUID clientMutationId) {
        return sessions.findByUserIdAndClientMutationId(userId, clientMutationId)
                .map(session -> deserializeCompletion(session.getCompletionResult()));
    }

    private String serializeCompletion(WorkoutCompleted result) {
        try {
            return objectMapper.writeValueAsString(result);
        } catch (JacksonException e) {
            throw new IllegalStateException("No se pudo guardar el resultado del entrenamiento", e);
        }
    }

    private WorkoutCompleted deserializeCompletion(String result) {
        if (result == null || result.isBlank()) {
            throw new IllegalStateException("El resultado idempotente del entrenamiento no está disponible");
        }
        try {
            return objectMapper.readValue(result, WorkoutCompleted.class);
        } catch (JacksonException e) {
            throw new IllegalStateException("No se pudo recuperar el resultado del entrenamiento", e);
        }
    }

    @Transactional(readOnly = true)
    public List<WorkoutSummary> history(Long userId, int page, int size) {
        return sessions.findByUserIdOrderByFinishedAtDesc(userId, PageRequest.of(page, Math.min(size, 50))).stream()
                .map(WorkoutSummary::of).toList();
    }

    public long count(Long userId) {
        return sessions.countByUserId(userId);
    }

    @Transactional(readOnly = true)
    public List<ProgressionAdvice> progression(Long userId, List<Long> requestedExerciseIds) {
        List<Long> exerciseIds = requestedExerciseIds.stream().filter(Objects::nonNull).distinct().toList();
        if (exerciseIds.size() > 100) {
            throw ApiException.badRequest("TOO_MANY_EXERCISES", "Solo puedes consultar la progresión de hasta 100 ejercicios");
        }
        if (exerciseIds.isEmpty()) return List.of();

        Map<Long, List<WorkoutSetRepository.PreviousExerciseSet>> previousByExercise =
                sets.previousSetsByExercise(userId, exerciseIds).stream()
                        .collect(Collectors.groupingBy(WorkoutSetRepository.PreviousExerciseSet::getExerciseId));
        return previousByExercise.entrySet().stream().map(entry -> {
            List<WorkoutSetRepository.PreviousExerciseSet> rows = entry.getValue();
            List<SetDto> previousSets = rows.stream()
                    .map(row -> new SetDto(row.getSetNumber(), row.getReps(), row.getWeightKg(), row.getSetType())).toList();
            SetDto lastSet = previousSets.getLast();
            ProgressionRules.Goal goal = ProgressionRules.next(lastSet);
            WorkoutSetRepository.PreviousExerciseSet first = rows.getFirst();
            return new ProgressionAdvice(entry.getKey(), first.getExerciseName(), first.getFinishedAt(),
                    previousSets, goal.weightKg(), goal.reps(), goal.recommendation());
        }).toList();
    }

    @Transactional(readOnly = true)
    public WorkoutDetail detail(Long userId, Long sessionId, boolean isAdmin) {
        WorkoutSession s = sessions.findById(sessionId).orElseThrow(() -> ApiException.notFound("Entrenamiento"));
        if (!isAdmin && !s.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("No puedes ver este entrenamiento");
        }
        return detail(s);
    }

    @Transactional(readOnly = true)
    public WorkoutDetail profileDetail(Long profileId, Long sessionId) {
        WorkoutSession s = sessions.findById(sessionId).orElseThrow(() -> ApiException.notFound("Entrenamiento"));
        if (!s.getUser().getId().equals(profileId)) {
            throw ApiException.notFound("Entrenamiento");
        }
        return detail(s);
    }

    private WorkoutDetail detail(WorkoutSession s) {
        Map<Exercise, List<WorkoutSet>> grouped = s.getSets().stream()
                .collect(Collectors.groupingBy(WorkoutSet::getExercise, LinkedHashMap::new, Collectors.toList()));
        List<ExerciseLog> logs = grouped.entrySet().stream().map(en -> new ExerciseLog(en.getKey().getId(),
                en.getKey().getName(), en.getKey().getMuscleGroup(),
                en.getValue().stream().map(x -> new SetDto(x.getSetNumber(), x.getReps(), x.getWeightKg(), x.getSetType())).toList())).toList();
        return new WorkoutDetail(WorkoutSummary.of(s), logs);
    }

    /** RF-13: gráfica de fuerza por ejercicio (mejor serie por sesión). */
    @Transactional(readOnly = true)
    public StrengthSeries strength(Long userId, Long exerciseId, int months) {
        Exercise e = exercises.findById(exerciseId).orElseThrow(() -> ApiException.notFound("Ejercicio"));
        Instant from = LocalDate.now(clock).minusMonths(months).atStartOfDay(clock.getZone()).toInstant();
        List<StrengthPoint> points = sets.strengthSeries(userId, exerciseId, from).stream()
                .map(r -> new StrengthPoint((Instant) r[0], ((Number) r[1]).doubleValue())).toList();
        return new StrengthSeries(e.getId(), e.getName(), points,
                points.isEmpty() ? null : points.getFirst().weightKg(), points.isEmpty() ? null : points.getLast().weightKg());
    }

    @Transactional(readOnly = true)
    public List<TrainedExercise> trainedExercises(Long userId) {
        return sets.trainedExercises(userId).stream().map(e -> new TrainedExercise(e.getId(), e.getName(), e.getMuscleGroup()))
                .sorted(Comparator.comparing(TrainedExercise::name)).toList();
    }

    @Transactional(readOnly = true)
    public List<MuscleExercise> trainedExercisesByMuscle(Long userId, MuscleGroup muscle) {
        if (!MuscleGroup.rankableGroups().contains(muscle)) return List.of();
        return sets.trainedExercisesByMuscle(userId, muscle).stream()
                .map(exercise -> new MuscleExercise(exercise.getExerciseId(), exercise.getExerciseName(),
                        exercise.getSetCount(), exercise.getTotalVolumeKg(), exercise.getBestEstimatedOneRmKg()))
                .toList();
    }
}
