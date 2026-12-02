package com.berserkgym.challenge;

import com.berserkgym.challenge.Challenge.ChallengeVisibility;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.user.UserSummary;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class ChallengeDtos {

    private ChallengeDtos() {}

    /** CU-03: formulario "Crear Nuevo Reto". */
    public record CreateChallengeRequest(
            @NotBlank @Size(max = 40) String name,
            @Size(max = 200) String description,
            @NotNull GoalType goalType,
            @DecimalMin(value = "1") @DecimalMax("100000000") Double targetValue,
            @NotNull LocalDate startDate,
            @NotNull LocalDate endDate,
            @NotNull ChallengeVisibility visibility,
            Long exerciseId,
            @Min(0) @Max(5000) Integer xpReward,
            @Size(max = ImageDataUrls.MAX_DATA_URL_CHARS) String imageUrl) {}

    public record ChallengeDto(Long id, String name, String description, GoalType goalType, String unit,
                               Double targetValue, LocalDate startDate, LocalDate endDate, Instant endsAt,
                               ChallengeVisibility visibility, boolean official, UserSummary creator, Long exerciseId,
                               String exerciseName, int xpReward, String imageUrl, boolean collective,
                               long participants, double progressValue, double progressPct, boolean joined,
                               Double myProgress, boolean myCompleted, Long myRank, boolean completed, String status) {}

    public record ParticipantDto(int rank, UserSummary user, double progress, boolean completed, int placementXp) {}

    public record ChallengeDetail(ChallengeDto challenge, List<ParticipantDto> ranking) {}
}
