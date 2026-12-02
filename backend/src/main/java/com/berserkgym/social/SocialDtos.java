package com.berserkgym.social;

import com.berserkgym.exercise.MuscleGroup;
import com.berserkgym.user.UserSummary;
import com.berserkgym.gamification.RankService;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.List;

public final class SocialDtos {

    private SocialDtos() {}

    public enum Relation { NONE, FRIEND, PENDING_OUTGOING, PENDING_INCOMING }

    public record AthleteResult(UserSummary user, Relation relation, Long friendshipId) {}

    public record FriendDto(Long friendshipId, UserSummary user, int currentStreak, Instant since,
                            RankService.OverallRank overallRank) {}

    public record FriendRequestDto(Long id, UserSummary user, Instant createdAt) {}

    public record FriendsOverview(List<FriendDto> friends, List<FriendRequestDto> incoming, List<FriendRequestDto> outgoing) {}

    public record CommentDto(Long id, UserSummary author, String body, Instant createdAt) {
        public static CommentDto of(WorkoutComment c) {
            return new CommentDto(c.getId(), UserSummary.of(c.getUser()), c.getBody(), c.getCreatedAt());
        }
    }

    public record FeedRoutineExercise(String name, int sets, int reps, Double weightKg, MuscleGroup muscleGroup) {
        public FeedRoutineExercise(String name, int sets, int reps, Double weightKg) {
            this(name, sets, reps, weightKg, null);
        }
    }

    public record FeedRoutine(String name, List<FeedRoutineExercise> exercises) {}

    public record FeedExercise(String name, int sets, int reps, Double weightKg, MuscleGroup muscleGroup) {
        public FeedExercise(String name, int sets, int reps, Double weightKg) {
            this(name, sets, reps, weightKg, null);
        }
    }

    public record FeedItem(Long id, UserSummary author, String authorLevel, String title, String note, List<String> photoUrls,
                           FeedRoutine routine, List<FeedExercise> exercises,
                           Instant finishedAt, int durationMin, double totalVolumeKg, int exerciseCount,
                           String prExerciseName, Double prWeightKg,
                           long likes, boolean likedByMe, long commentsCount, List<CommentDto> latestComments,
                           boolean mine) {}

    public record LikeResult(boolean liked, long likes) {}

    public record CommentRequest(@NotBlank @Size(max = 500) String body) {}
}
