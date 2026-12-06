package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.berserkgym.equipment.EquipmentStatus;
import java.util.List;
import org.junit.jupiter.api.Test;

class ExerciseDtoTest {

    @Test
    void exposesCatalogPhotosInSummaryAndKeepsSingleImageFallback() {
        Exercise exercise = new Exercise();
        exercise.setImageUrl("https://example.test/first.jpg");
        exercise.setImageUrls("https://example.test/first.jpg|https://example.test/second.jpg");
        exercise.setVideoUrl("https://youtu.be/example");

        assertThat(ExerciseDto.summary(exercise).imageUrls())
                .containsExactly("https://example.test/first.jpg", "https://example.test/second.jpg");
        assertThat(ExerciseDto.summary(exercise).videoUrl()).isEqualTo("https://youtu.be/example");

        exercise.setImageUrls(null);
        assertThat(ExerciseDto.summary(exercise).imageUrls())
                .isEqualTo(List.of("https://example.test/first.jpg"));
    }

    @Test
    void exposesUploadedVideosThroughTheRenewableExerciseVideoRoute() {
        Exercise exercise = new Exercise();
        exercise.setId(42L);
        exercise.setVideoPath("exercise-videos/42.mp4");

        assertThat(ExerciseDto.of(exercise).videoUrl()).isEqualTo("exercises/42/video");
    }

    @Test
    void mapsTheLightweightCatalogProjectionToTheExistingSummaryShape() {
        ExerciseSummaryProjection row = mock(ExerciseSummaryProjection.class);
        when(row.getId()).thenReturn(42L);
        when(row.getName()).thenReturn("Press banca");
        when(row.getEquipmentStatus()).thenReturn(EquipmentStatus.AVAILABLE);
        when(row.getAvailable()).thenReturn(true);
        when(row.getHasVideoPath()).thenReturn(true);
        when(row.getImageUrl()).thenReturn("https://example.test/press.jpg");
        when(row.getImageUrls()).thenReturn("https://example.test/press.jpg|https://example.test/side.jpg");

        ExerciseDto summary = ExerciseDto.summary(row);

        assertThat(summary.id()).isEqualTo(42L);
        assertThat(summary.instructionsEs()).isNull();
        assertThat(summary.videoUrl()).isEqualTo("exercises/42/video");
        assertThat(summary.imageUrls()).containsExactly(
                "https://example.test/press.jpg", "https://example.test/side.jpg");
        assertThat(summary.available()).isTrue();
    }
}
