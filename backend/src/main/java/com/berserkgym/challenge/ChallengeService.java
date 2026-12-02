package com.berserkgym.challenge;

import com.berserkgym.challenge.Challenge.ChallengeVisibility;
import com.berserkgym.challenge.ChallengeDtos.*;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.exercise.ExerciseRepository;
import com.berserkgym.gamification.XpService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.security.AuthUser;
import com.berserkgym.social.FriendshipRepository;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ChallengeService {

    public enum Scope { ALL, OFFICIAL, COMMUNITY, MINE, PARTICIPATED }

    public enum Status { ACTIVE, FINISHED }

    private static final int DEFAULT_COMMUNITY_XP = 100;
    private static final int DEFAULT_OFFICIAL_XP = 200;
    private static final int FIRST_PLACE_XP = 100;
    private static final int SECOND_PLACE_XP = 75;
    private static final int THIRD_PLACE_XP = 50;
    private static final int COMPLETION_XP = 25;

    private final ChallengeRepository challenges;
    private final ChallengeParticipantRepository participants;
    private final ExerciseRepository exercises;
    private final UserRepository users;
    private final FriendshipRepository friendships;
    private final XpService xp;
    private final NotificationService notifications;
    private final WorkoutSetRepository workoutSets;
    private final Clock clock;

    public ChallengeService(ChallengeRepository challenges, ChallengeParticipantRepository participants,
                            ExerciseRepository exercises, UserRepository users, FriendshipRepository friendships,
                            XpService xp, NotificationService notifications, WorkoutSetRepository workoutSets,
                            Clock clock) {
        this.challenges = challenges;
        this.participants = participants;
        this.exercises = exercises;
        this.users = users;
        this.friendships = friendships;
        this.xp = xp;
        this.notifications = notifications;
        this.workoutSets = workoutSets;
        this.clock = clock;
    }

    // ------------------------------------------------------------------ consulta

    @Transactional
    public List<ChallengeDto> list(AuthUser me, Scope scope, Status status) {
        LocalDate today = LocalDate.now(clock);
        Set<Long> friends = scope == Scope.PARTICIPATED ? Set.of() : new HashSet<>(friendships.friendIds(me.id()));
        List<Challenge> base = status == Status.FINISHED ? challenges.findFinished(today) : challenges.findNotFinished(today);
        if (status == Status.FINISHED) {
            base.forEach(challenge -> grantPlacementRewards(challenge.getId(), today));
        }
        List<Challenge> visible;
        Map<Long, ChallengeParticipant> mine;
        if (scope == Scope.PARTICIPATED) {
            List<Long> baseIds = base.stream().map(Challenge::getId).toList();
            mine = baseIds.isEmpty() ? Map.of() : participants.findMine(me.id(), baseIds).stream()
                    .collect(Collectors.toMap(p -> p.getChallenge().getId(), Function.identity()));
            visible = base.stream().filter(c -> mine.containsKey(c.getId())).toList();
        } else {
            visible = base.stream().filter(c -> canSee(me, c, friends)).toList();
            if (visible.isEmpty()) {
                return List.of();
            }
            List<Long> visibleIds = visible.stream().map(Challenge::getId).toList();
            mine = participants.findMine(me.id(), visibleIds).stream()
                    .collect(Collectors.toMap(p -> p.getChallenge().getId(), Function.identity()));
        }
        if (visible.isEmpty()) {
            return List.of();
        }
        List<Long> ids = visible.stream().map(Challenge::getId).toList();
        Map<Long, Object[]> stats = participants.statsFor(ids).stream().collect(Collectors.toMap(r -> (Long) r[0], r -> r));

        List<Challenge> selected = visible.stream()
                .filter(c -> switch (scope) {
                    case ALL -> true;
                    case OFFICIAL -> c.isOfficial();
                    case COMMUNITY -> !c.isOfficial();
                    case MINE -> mine.containsKey(c.getId()) || c.getCreator().getId().equals(me.id());
                    case PARTICIPATED -> mine.containsKey(c.getId());
                })
                .toList();
        Map<Long, Double> personalBests = personalBestsByExercise(me.id(), selected);
        List<Long> joinedIds = selected.stream().filter(c -> mine.containsKey(c.getId()))
                .map(Challenge::getId).toList();
        Map<Long, Long> positions = joinedIds.isEmpty() ? Map.of()
                : participants.positionsForUser(me.id(), joinedIds).stream()
                        .collect(Collectors.toMap(row -> (Long) row[0],
                                row -> ((Number) row[1]).longValue() + 1));
        return selected.stream().map(c -> {
            Double personalBest = c.getExercise() == null ? null : personalBests.get(c.getExercise().getId());
            return toDto(c, stats.get(c.getId()), mine.get(c.getId()), today, personalBest,
                    positions.get(c.getId()));
        }).toList();
    }

    @Transactional
    public ChallengeDetail detail(AuthUser me, Long id) {
        Challenge c = find(id);
        LocalDate today = LocalDate.now(clock);
        if (c.getEndDate().isBefore(today)) {
            grantPlacementRewards(id, today);
        }
        var mine = participants.findByChallengeIdAndUserId(id, me.id());
        if (mine.isEmpty() && !canSee(me, c, new HashSet<>(friendships.friendIds(me.id())))) {
            throw ApiException.forbidden("Este reto es solo para amigos del creador");
        }
        var stats = participants.statsFor(List.of(id)).stream().findFirst().orElse(null);
        var mineParticipant = mine.orElse(null);
        List<ChallengeParticipant> top = participants.ranking(id, Pageable.unpaged());
        List<ParticipantDto> ranking = new ArrayList<>();
        for (int i = 0; i < top.size(); i++) {
            ChallengeParticipant p = top.get(i);
            int position = i + 1;
            int placementXp = c.getEndDate().isBefore(today) && !c.getGoalType().isCollective()
                    ? placementXp(position, p.isCompleted()) : 0;
            ranking.add(new ParticipantDto(position, UserSummary.of(p.getUser()), p.getProgress(),
                    p.isCompleted(), placementXp));
        }
        Double personalBest = personalBest(me.id(), c);
        return new ChallengeDetail(toDto(c, stats, mineParticipant, today, personalBest), ranking);
    }

    @Scheduled(cron = "0 5 0 * * *", zone = "${berserk.timezone:America/Bogota}")
    @Transactional
    public void grantExpiredChallengePlacementRewards() {
        LocalDate today = LocalDate.now(clock);
        challenges.findFinishedWithoutPlacementRewards(today)
                .forEach(challenge -> grantPlacementRewards(challenge.getId(), today));
    }

    // ------------------------------------------------------------------ comandos

    /** CU-03: crear reto. Si lo crea un administrador, es oficial. El creador se une automáticamente. */
    @Transactional
    public ChallengeDto create(AuthUser me, CreateChallengeRequest req) {
        LocalDate today = LocalDate.now(clock);
        if (req.startDate().isBefore(today)) {
            throw ApiException.badRequest("INVALID_DATES", "El reto no puede empezar en el pasado");
        }
        if (req.endDate().isBefore(req.startDate())) {
            throw ApiException.badRequest("INVALID_DATES", "La fecha de fin debe ser posterior al inicio");
        }
        ImageDataUrls.validateReference(req.imageUrl());
        if (ChronoUnit.DAYS.between(req.startDate(), req.endDate()) > 365) {
            throw ApiException.badRequest("INVALID_DATES", "Un reto puede durar como máximo un año");
        }
        if (req.goalType() == GoalType.ONE_RM) {
            if (req.exerciseId() == null) {
                throw ApiException.badRequest("EXERCISE_REQUIRED", "Elige un ejercicio del catálogo para comparar el peso máximo");
            }
        } else if (req.targetValue() == null) {
            throw ApiException.badRequest("TARGET_REQUIRED", "Indica la meta del reto");
        }
        User creator = users.findById(me.id()).orElseThrow();
        Challenge c = new Challenge();
        c.setName(req.name().trim());
        c.setDescription(req.description());
        c.setGoalType(req.goalType());
        c.setTargetValue(req.goalType() == GoalType.ONE_RM ? null : req.targetValue());
        c.setStartDate(req.startDate());
        c.setEndDate(req.endDate());
        c.setVisibility(req.visibility());
        c.setOfficial(me.isAdmin() || me.isTrainer());
        c.setCreator(creator);
        c.setImageUrl(req.imageUrl());
        c.setCreatedAt(clock.instant());
        c.setXpReward(me.isAdmin() && req.xpReward() != null ? req.xpReward()
                : c.isOfficial() ? DEFAULT_OFFICIAL_XP : DEFAULT_COMMUNITY_XP);
        if (req.exerciseId() != null) {
            var exercise = exercises.findById(req.exerciseId()).orElseThrow(() -> ApiException.notFound("Ejercicio"));
            c.setExercise(exercise);
        }
        challenges.save(c);
        Double personalBest = personalBest(me.id(), c);
        ChallengeParticipant p = null;
        if (!c.isOfficial()) {
            p = new ChallengeParticipant(c, creator, clock.instant());
            updatePersonalBest(p, personalBest);
            p = participants.save(p);
        }
        return toDto(c, null, p, today, personalBest);
    }

    @Transactional
    public ChallengeDto join(AuthUser me, Long id) {
        Challenge c = find(id);
        LocalDate today = LocalDate.now(clock);
        if (!canSee(me, c, new HashSet<>(friendships.friendIds(me.id())))) {
            throw ApiException.forbidden("Este reto es solo para amigos del creador");
        }
        if (c.getEndDate().isBefore(today)) {
            throw ApiException.badRequest("CHALLENGE_FINISHED", "Este reto ya terminó");
        }
        ChallengeParticipant p = participants.findByChallengeIdAndUserId(id, me.id())
                .orElseGet(() -> new ChallengeParticipant(c, users.getReferenceById(me.id()), clock.instant()));
        Double personalBest = personalBest(me.id(), c);
        updatePersonalBest(p, personalBest);
        p = participants.save(p);
        return toDto(c, participants.statsFor(List.of(id)).stream().findFirst().orElse(null), p, today,
                personalBest);
    }

    @Transactional
    public void leave(AuthUser me, Long id) {
        participants.findByChallengeIdAndUserId(id, me.id()).ifPresent(participants::delete);
    }

    @Transactional
    public void delete(AuthUser me, Long id) {
        Challenge c = find(id);
        if (!me.isAdmin() && !c.getCreator().getId().equals(me.id())) {
            throw ApiException.forbidden("Solo el creador puede eliminar el reto");
        }
        challenges.delete(c);
    }

    // ------------------------------------------------------------------ progreso automático (CU-02 paso 5)

    /**
     * Suma el entrenamiento a los retos activos del usuario.
     *
     * @param bestWeightByExercise mejor peso real registrado por ejercicio en esta sesión
     * @return nombres de los retos completados gracias a este entrenamiento
     */
    @Transactional
    public List<String> onWorkout(User user, LocalDate day, double volume, Map<Long, Double> bestWeightByExercise,
                                  boolean firstWorkoutOfDay, int currentStreak) {
        List<String> completed = new ArrayList<>();
        double bestAny = bestWeightByExercise.values().stream().mapToDouble(Double::doubleValue).max().orElse(0);
        for (ChallengeParticipant p : participants.findOpenForUserOn(user.getId(), day)) {
            Challenge c = p.getChallenge();
            switch (c.getGoalType()) {
                case VOLUME_KG -> p.setProgress(p.getProgress() + volume);
                case DAYS_TRAINED -> {
                    if (firstWorkoutOfDay) {
                        p.setProgress(p.getProgress() + 1);
                    }
                }
                case ONE_RM -> {
                    double best = c.getExercise() != null
                            ? bestWeightByExercise.getOrDefault(c.getExercise().getId(), 0.0) : bestAny;
                    p.setProgress(Math.max(p.getProgress(), Math.round(best * 10) / 10.0));
                }
                case CONSECUTIVE_ATTENDANCE -> p.setProgress(Math.max(p.getProgress(), currentStreak));
            }
            checkCompletion(c, p).ifPresent(completed::add);
        }
        return completed;
    }

    /** Un acceso validado en recepción cuenta para los retos de asistencia consecutiva. */
    @Transactional
    public void onAttendance(User user, LocalDate day, int currentStreak) {
        for (ChallengeParticipant p : participants.findOpenForUserOn(user.getId(), day)) {
            if (p.getChallenge().getGoalType() == GoalType.CONSECUTIVE_ATTENDANCE) {
                p.setProgress(Math.max(p.getProgress(), currentStreak));
                checkCompletion(p.getChallenge(), p);
            }
        }
    }

    private Optional<String> checkCompletion(Challenge c, ChallengeParticipant p) {
        if (c.getGoalType() == GoalType.ONE_RM) {
            return Optional.empty();
        }
        if (c.getGoalType().isCollective()) {
            participants.flush();
            if (c.getCompletedAt() == null && participants.sumProgress(c.getId()) >= c.getTargetValue()) {
                c.setCompletedAt(clock.instant());
                for (ChallengeParticipant other : participants.findByChallengeId(c.getId())) {
                    reward(c, other);
                }
                return Optional.of(c.getName());
            }
        } else if (!p.isCompleted() && p.getProgress() >= c.getTargetValue()) {
            reward(c, p);
            return Optional.of(c.getName());
        }
        return Optional.empty();
    }

    private void grantPlacementRewards(Long challengeId, LocalDate today) {
        Challenge challenge = challenges.findByIdForPlacementReward(challengeId).orElseThrow();
        if (!challenge.getEndDate().isBefore(today) || challenge.isPlacementRewardsGranted()) {
            return;
        }
        if (!challenge.getGoalType().isCollective()) {
            List<ChallengeParticipant> ranking = participants.ranking(challengeId, Pageable.unpaged());
            for (int i = 0; i < ranking.size(); i++) {
                ChallengeParticipant participant = ranking.get(i);
                int reward = placementXp(i + 1, participant.isCompleted());
                if (reward > 0) {
                    xp.add(participant.getUser(), reward);
                    notifications.notify(participant.getUser(), NotificationType.CHALLENGE_COMPLETED,
                            "¡Resultado del reto!",
                            "Puesto " + (i + 1) + " en «" + challenge.getName() + "». +" + reward + " XP");
                }
            }
        }
        challenge.setPlacementRewardsGranted(true);
    }

    private int placementXp(int rank, boolean completed) {
        return switch (rank) {
            case 1 -> FIRST_PLACE_XP;
            case 2 -> SECOND_PLACE_XP;
            case 3 -> THIRD_PLACE_XP;
            default -> completed ? COMPLETION_XP : 0;
        };
    }

    private void reward(Challenge c, ChallengeParticipant p) {
        p.setCompleted(true);
        p.setCompletedAt(clock.instant());
        xp.add(p.getUser(), c.getXpReward());
        notifications.notify(p.getUser(), NotificationType.CHALLENGE_COMPLETED, "¡Reto conquistado!",
                "«" + c.getName() + "» completado. +" + c.getXpReward() + " XP");
    }

    // ------------------------------------------------------------------ helpers

    private Challenge find(Long id) {
        return challenges.findById(id).orElseThrow(() -> ApiException.notFound("Reto"));
    }

    private boolean canSee(AuthUser me, Challenge c, Set<Long> friends) {
        return me.isAdmin() || c.isOfficial() || c.getVisibility() == ChallengeVisibility.PUBLIC
                || c.getCreator().getId().equals(me.id()) || friends.contains(c.getCreator().getId());
    }

    private ChallengeDto toDto(Challenge c, Object[] stats, ChallengeParticipant mine, LocalDate today,
                               Double personalBest) {
        Long myRank = mine == null ? null
                : participants.countBefore(c.getId(), mine.getProgress(), mine.getJoinedAt(), mine.getId()) + 1;
        return toDto(c, stats, mine, today, personalBest, myRank);
    }

    private ChallengeDto toDto(Challenge c, Object[] stats, ChallengeParticipant mine, LocalDate today,
                               Double personalBest, Long myRank) {
        long count = stats == null ? (mine == null ? 0 : 1) : (Long) stats[1];
        double sum = stats == null ? (mine == null ? 0 : mine.getProgress()) : ((Number) stats[2]).doubleValue();
        boolean collective = c.getGoalType().isCollective();
        double progressValue = collective ? sum : mine == null ? 0 : mine.getProgress();
        boolean historicalParticipant = c.getEndDate().isBefore(today) && mine != null;
        if (c.getGoalType() == GoalType.ONE_RM && personalBest != null && !historicalParticipant) {
            progressValue = Math.max(progressValue, personalBest);
        }
        Double targetValue = c.getTargetValue();
        double pct = targetValue == null || targetValue <= 0
                ? 0 : Math.min(100, Math.round(progressValue * 1000 / targetValue) / 10.0);
        boolean completed = collective ? c.getCompletedAt() != null : mine != null && mine.isCompleted();
        String status = c.getStartDate().isAfter(today) ? "UPCOMING" : c.getEndDate().isBefore(today) ? "FINISHED" : "ACTIVE";
        return new ChallengeDto(c.getId(), c.getName(), c.getDescription(), c.getGoalType(), c.getGoalType().unit(),
                targetValue, c.getStartDate(), c.getEndDate(),
                c.getEndDate().plusDays(1).atStartOfDay(clock.getZone()).toInstant(), c.getVisibility(), c.isOfficial(),
                UserSummary.of(c.getCreator()), c.getExercise() == null ? null : c.getExercise().getId(),
                c.getExercise() == null ? null : c.getExercise().getName(), c.getXpReward(), c.getImageUrl(), collective,
                count, progressValue, pct, mine != null, mine == null ? null : mine.getProgress(),
                mine != null && mine.isCompleted(), myRank, completed, status);
    }

    private Map<Long, Double> personalBestsByExercise(Long userId, List<Challenge> selected) {
        List<Long> exerciseIds = selected.stream()
                .filter(c -> c.getGoalType() == GoalType.ONE_RM && c.getExercise() != null)
                .map(c -> c.getExercise().getId())
                .distinct()
                .toList();
        if (exerciseIds.isEmpty()) return Map.of();
        return workoutSets.maxWeightsByExercises(userId, exerciseIds).stream()
                .collect(Collectors.toMap(row -> (Long) row[0], row -> ((Number) row[1]).doubleValue()));
    }

    private Double personalBest(Long userId, Challenge challenge) {
        if (challenge.getGoalType() != GoalType.ONE_RM || challenge.getExercise() == null) return null;
        return workoutSets.maxWeight(userId, challenge.getExercise().getId());
    }

    private void updatePersonalBest(ChallengeParticipant participant, Double personalBest) {
        if (personalBest != null) {
            participant.setProgress(Math.max(participant.getProgress(), personalBest));
        }
    }
}
