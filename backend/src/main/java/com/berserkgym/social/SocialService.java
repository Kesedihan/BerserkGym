package com.berserkgym.social;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.FuzzyTextSearch;
import com.berserkgym.gamification.RankService;
import com.berserkgym.gamification.XpService;
import com.berserkgym.gamification.StreakService;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.routine.Routine;
import com.berserkgym.routine.RoutineRepository;
import com.berserkgym.social.SocialDtos.*;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import com.berserkgym.workout.WorkoutSession;
import com.berserkgym.workout.WorkoutSessionRepository;
import com.berserkgym.workout.WorkoutSetRepository;
import java.time.Clock;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** RF-11: buscador de atletas, amistades y feed de entrenamientos con likes y comentarios. */
@Service
public class SocialService {

    public enum ConnectionType { FRIENDS, FOLLOWERS, FOLLOWING }

    private final FriendshipRepository friendships;
    private final FollowRepository follows;
    private final UserRepository users;
    private final WorkoutSessionRepository sessions;
    private final WorkoutSetRepository sets;
    private final RoutineRepository routines;
    private final WorkoutLikeRepository likes;
    private final WorkoutCommentRepository comments;
    private final StreakService streaks;
    private final RankService ranks;
    private final NotificationService notifications;
    private final Clock clock;

    public SocialService(FriendshipRepository friendships, FollowRepository follows, UserRepository users,
                         WorkoutSessionRepository sessions, WorkoutSetRepository sets, RoutineRepository routines,
                         WorkoutLikeRepository likes, WorkoutCommentRepository comments, StreakService streaks,
                         RankService ranks, NotificationService notifications, Clock clock) {
        this.friendships = friendships;
        this.follows = follows;
        this.users = users;
        this.sessions = sessions;
        this.sets = sets;
        this.routines = routines;
        this.likes = likes;
        this.comments = comments;
        this.streaks = streaks;
        this.ranks = ranks;
        this.notifications = notifications;
        this.clock = clock;
    }

    public List<Long> friendIds(Long userId) {
        return friendships.friendIds(userId);
    }

    // ------------------------------------------------------------------ amigos

    @Transactional(readOnly = true)
    public List<AthleteResult> search(Long me, String query) {
        if (query == null || query.trim().length() < 2) {
            return List.of();
        }
        String like = "%" + query.trim().toLowerCase(Locale.ROOT) + "%";
        Map<Long, Friendship> relations = friendships.allOf(me).stream()
                .collect(Collectors.toMap(f -> f.other(me).getId(), f -> f, (a, b) -> a));
        List<User> matches = users.searchAthletes(like, me, PageRequest.of(0, 20));
        if (matches.isEmpty()) {
            matches = users.findEnabledAthletes().stream()
                    .filter(user -> !user.getId().equals(me))
                    .filter(user -> FuzzyTextSearch.matches(query, user.getFullName(), user.getNickname()))
                    .sorted(Comparator.comparing(User::getNickname, String.CASE_INSENSITIVE_ORDER))
                    .limit(20)
                    .toList();
        }
        return matches.stream().map(u -> {
            Friendship f = relations.get(u.getId());
            Relation rel = f == null ? Relation.NONE
                    : f.getStatus() == Friendship.Status.ACCEPTED ? Relation.FRIEND
                    : f.getRequester().getId().equals(me) ? Relation.PENDING_OUTGOING : Relation.PENDING_INCOMING;
            return new AthleteResult(UserSummary.of(u), rel, f == null ? null : f.getId());
        }).toList();
    }

    @Transactional(readOnly = true)
    public FriendsOverview overview(Long me) {
        List<Friendship> accepted = friendships.acceptedOf(me);
        List<User> friendUsers = accepted.stream().map(friendship -> friendship.other(me)).toList();
        List<Long> friendIds = friendUsers.stream().map(User::getId).toList();
        Map<Long, Integer> currentStreaks = streaks.currentStreaks(friendIds);
        Map<Long, RankService.OverallRank> overallRanks = ranks.overallRanks(friendUsers);
        List<FriendDto> friends = accepted.stream().map(f -> {
            User other = f.other(me);
            return new FriendDto(f.getId(), UserSummary.of(other), currentStreaks.getOrDefault(other.getId(), 0),
                    f.getRespondedAt(), overallRanks.get(other.getId()));
        }).toList();
        List<FriendRequestDto> incoming = friendships.incoming(me).stream()
                .map(f -> new FriendRequestDto(f.getId(), UserSummary.of(f.getRequester()), f.getCreatedAt())).toList();
        List<FriendRequestDto> outgoing = friendships.outgoing(me).stream()
                .map(f -> new FriendRequestDto(f.getId(), UserSummary.of(f.getAddressee()), f.getCreatedAt())).toList();
        return new FriendsOverview(friends, incoming, outgoing);
    }

    @Transactional(readOnly = true)
    public List<UserSummary> connections(Long profileId, ConnectionType type, int page, int size) {
        int boundedSize = Math.max(1, Math.min(size, 50));
        PageRequest pageable = PageRequest.of(Math.max(0, page), boundedSize);
        if (type == ConnectionType.FRIENDS) {
            return friendships.acceptedPageOf(profileId, pageable).getContent().stream()
                    .map(friendship -> UserSummary.of(friendship.other(profileId))).toList();
        }
        List<Long> ids = switch (type) {
            case FRIENDS -> throw new IllegalStateException("Friend connections are paged by the repository");
            case FOLLOWERS -> follows.followerIds(profileId, pageable);
            case FOLLOWING -> follows.followingIds(profileId, pageable);
        };
        Map<Long, User> usersById = users.findAllById(ids).stream()
                .filter(User::isEnabled).filter(User::hasAthleteAccess)
                .collect(Collectors.toMap(User::getId, Function.identity()));
        return ids.stream().map(usersById::get).filter(Objects::nonNull).map(UserSummary::of).toList();
    }

    @Transactional
    public boolean follow(Long me, Long targetId) {
        if (me.equals(targetId)) {
            throw ApiException.badRequest("SELF_FOLLOW", "No puedes seguirte a ti mismo");
        }
        User target = users.findById(targetId).filter(User::isEnabled).filter(User::hasAthleteAccess)
                .orElseThrow(() -> ApiException.notFound("Usuario"));
        if (!follows.existsByFollowerIdAndFollowedId(me, targetId)) {
            Follow follow = new Follow();
            follow.setFollower(users.getReferenceById(me));
            follow.setFollowed(target);
            follow.setCreatedAt(clock.instant());
            follows.save(follow);
        }
        return true;
    }

    @Transactional
    public void unfollow(Long me, Long targetId) {
        follows.deleteByFollowerIdAndFollowedId(me, targetId);
    }

    @Transactional
    public AthleteResult request(Long me, Long targetId) {
        if (me.equals(targetId)) {
            throw ApiException.badRequest("SELF_FRIEND", "No puedes agregarte a ti mismo");
        }
        User target = users.findById(targetId).filter(User::isEnabled).orElseThrow(() -> ApiException.notFound("Atleta"));
        Optional<Friendship> existing = friendships.between(me, targetId);
        if (existing.isPresent()) {
            Friendship f = existing.get();
            // Si el otro ya me había invitado, aceptar directamente.
            if (f.getStatus() == Friendship.Status.PENDING && f.getAddressee().getId().equals(me)) {
                return accept(me, f.getId());
            }
            Relation rel = f.getStatus() == Friendship.Status.ACCEPTED ? Relation.FRIEND : Relation.PENDING_OUTGOING;
            return new AthleteResult(UserSummary.of(target), rel, f.getId());
        }
        Friendship f = new Friendship();
        User requester = users.getReferenceById(me);
        f.setRequester(requester);
        f.setAddressee(target);
        f.setCreatedAt(clock.instant());
        friendships.save(f);
        User meUser = users.findById(me).orElseThrow();
        notifications.notify(target, NotificationType.FRIEND_REQUEST, "Nueva solicitud de amistad",
                meUser.getNickname() + " quiere entrenar contigo.", true);
        return new AthleteResult(UserSummary.of(target), Relation.PENDING_OUTGOING, f.getId());
    }

    @Transactional
    public AthleteResult accept(Long me, Long friendshipId) {
        Friendship f = friendships.findById(friendshipId).orElseThrow(() -> ApiException.notFound("Solicitud"));
        if (!f.getAddressee().getId().equals(me) || f.getStatus() != Friendship.Status.PENDING) {
            throw ApiException.forbidden("No puedes aceptar esta solicitud");
        }
        f.setStatus(Friendship.Status.ACCEPTED);
        f.setRespondedAt(clock.instant());
        notifications.notify(f.getRequester(), NotificationType.FRIEND_ACCEPTED, "Solicitud aceptada",
                f.getAddressee().getNickname() + " ahora es tu amigo. ¡A competir!", true);
        return new AthleteResult(UserSummary.of(f.getRequester()), Relation.FRIEND, f.getId());
    }

    /** Rechazar una solicitud, cancelar una enviada o eliminar una amistad. */
    @Transactional
    public void remove(Long me, Long friendshipId) {
        Friendship f = friendships.findById(friendshipId).orElseThrow(() -> ApiException.notFound("Amistad"));
        if (!f.getRequester().getId().equals(me) && !f.getAddressee().getId().equals(me)) {
            throw ApiException.forbidden("No forma parte de tus amistades");
        }
        friendships.delete(f);
    }

    // ------------------------------------------------------------------ feed

    @Transactional(readOnly = true)
    public List<FeedItem> feed(Long me, int page, int size) {
        Set<Long> authors = new LinkedHashSet<>(friendships.friendIds(me));
        authors.addAll(follows.followingIds(me));
        authors.add(me);
        List<WorkoutSession> list = sessions.findFeed(authors, PageRequest.of(Math.max(page, 0), Math.max(1, Math.min(size, 50))));
        if (list.isEmpty()) {
            return List.of();
        }

        List<Long> ids = list.stream().map(WorkoutSession::getId).toList();
        Map<Long, List<FeedExercise>> exercisesBySession = sets.feedExerciseSummary(ids).stream()
                .collect(Collectors.groupingBy(WorkoutSetRepository.FeedExerciseSummary::getSessionId,
                        Collectors.mapping(row -> new FeedExercise(row.getExerciseName(),
                                Math.toIntExact(row.getSetCount()), Math.toIntExact(row.getReps()), row.getMaxWeightKg(),
                                row.getMuscleGroup()),
                                Collectors.toList())));
        List<Long> routineIds = list.stream().map(WorkoutSession::getRoutine).filter(Objects::nonNull)
                .map(Routine::getId).distinct().toList();
        Map<Long, Routine> routinesById = routineIds.isEmpty() ? Map.of()
                : routines.findAllWithExercisesByIdIn(routineIds).stream()
                        .collect(Collectors.toMap(Routine::getId, Function.identity()));
        Map<Long, Long> likeCounts = toCountMap(likes.countBySessionIds(ids));
        Set<Long> liked = new HashSet<>(likes.likedByUser(me, ids));
        Map<Long, List<WorkoutComment>> commentsBySession = comments.findBySessions(ids).stream()
                .collect(Collectors.groupingBy(c -> c.getSession().getId()));
        return list.stream().map(s -> {
            List<WorkoutComment> cs = commentsBySession.getOrDefault(s.getId(), List.of());
            List<CommentDto> latest = cs.stream().limit(2).map(CommentDto::of).toList().reversed();
            List<String> photoUrls = s.getPhotos() == null || s.getPhotos().isBlank()
                    ? List.of() : List.of(s.getPhotos().split("\\n"));
            Routine routine = s.getRoutine() == null ? null : routinesById.get(s.getRoutine().getId());
            FeedRoutine routineDto = routine == null ? null : new FeedRoutine(routine.getName(),
                    routine.effectiveExercises().stream()
                            .map(item -> new FeedRoutineExercise(item.getExercise().getName(), item.getSets(),
                                    item.getReps(), item.getWeightKg(), item.getExercise().getMuscleGroup()))
                            .toList());
            List<FeedExercise> exerciseDtos = exercisesBySession.getOrDefault(s.getId(), List.of());
            if (exerciseDtos.isEmpty() && routineDto != null) {
                exerciseDtos = routineDto.exercises().stream()
                        .map(item -> new FeedExercise(item.name(), item.sets(), item.sets() * item.reps(),
                                item.weightKg(), item.muscleGroup()))
                        .toList();
            }
            return new FeedItem(s.getId(), UserSummary.of(s.getUser()), XpService.LevelInfo.of(s.getUser().getXp()).title(),
                    s.getTitle(), s.getNote(), photoUrls, routineDto, exerciseDtos, s.getFinishedAt(),
                    s.getDurationMin(), s.getTotalVolumeKg(), s.getExerciseCount(),
                    s.getPrExercise() == null ? null : s.getPrExercise().getName(), s.getPrWeightKg(),
                    likeCounts.getOrDefault(s.getId(), 0L), liked.contains(s.getId()), cs.size(), latest,
                    s.getUser().getId().equals(me));
        }).toList();
    }

    @Transactional
    public LikeResult toggleLike(Long me, Long sessionId) {
        WorkoutSession s = visibleSession(me, sessionId);
        Optional<WorkoutLike> existing = likes.findBySessionIdAndUserId(sessionId, me);
        boolean liked;
        if (existing.isPresent()) {
            likes.delete(existing.get());
            liked = false;
        } else {
            likes.save(new WorkoutLike(s, users.getReferenceById(me), clock.instant()));
            liked = true;
            if (!s.getUser().getId().equals(me)) {
                String who = users.findById(me).map(User::getNickname).orElse("Alguien");
                notifications.notify(s.getUser(), NotificationType.WORKOUT_LIKE, "¡Le dieron fuerza a tu entreno!",
                        who + " le dio like a «" + s.getTitle() + "».", false);
            }
        }
        likes.flush();
        return new LikeResult(liked, likes.countBySessionId(sessionId));
    }

    @Transactional(readOnly = true)
    public List<CommentDto> comments(Long me, Long sessionId) {
        visibleSession(me, sessionId);
        return comments.findBySession(sessionId).stream().map(CommentDto::of).toList();
    }

    @Transactional
    public CommentDto comment(Long me, Long sessionId, String body) {
        WorkoutSession s = visibleSession(me, sessionId);
        WorkoutComment c = new WorkoutComment();
        c.setSession(s);
        User author = users.findById(me).orElseThrow();
        c.setUser(author);
        c.setBody(body.trim());
        c.setCreatedAt(clock.instant());
        comments.save(c);
        if (!s.getUser().getId().equals(me)) {
            notifications.notify(s.getUser(), NotificationType.WORKOUT_COMMENT, "Nuevo comentario",
                    author.getNickname() + ": " + c.getBody(), false);
        }
        return CommentDto.of(c);
    }

    @Transactional
    public void deleteComment(Long me, Long commentId) {
        WorkoutComment c = comments.findById(commentId).orElseThrow(() -> ApiException.notFound("Comentario"));
        if (!c.getUser().getId().equals(me) && !c.getSession().getUser().getId().equals(me)) {
            throw ApiException.forbidden("No puedes borrar este comentario");
        }
        comments.delete(c);
    }

    private WorkoutSession visibleSession(Long me, Long sessionId) {
        WorkoutSession s = sessions.findById(sessionId).orElseThrow(() -> ApiException.notFound("Entrenamiento"));
        Long author = s.getUser().getId();
        if (!author.equals(me) && !friendships.friendIds(me).contains(author)
                && !follows.existsByFollowerIdAndFollowedId(me, author)) {
            throw ApiException.forbidden("Solo tus amigos o seguidores pueden ver este entrenamiento");
        }
        return s;
    }

    private static Map<Long, Long> toCountMap(List<Object[]> rows) {
        return rows.stream().collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
    }
}
