package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.social.StoryMediaStorage;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

class ExerciseControllerTest {

    @Test
    void deactivatesSelectedExercisesTogether() {
        Exercise first = new Exercise();
        Exercise second = new Exercise();
        ExerciseRepository repository = exercises();
        when(repository.findAllById(List.of(1L, 2L))).thenReturn(List.of(first, second));
        ExerciseController controller = controller(repository);

        controller.deactivateMany(new ExerciseController.BulkDeactivateRequest(List.of(1L, 2L)));

        assertThat(first.isActive()).isFalse();
        assertThat(second.isActive()).isFalse();
    }

    @Test
    void doesNotDeactivateAnyExerciseIfOneSelectedIdDoesNotExist() {
        Exercise existing = new Exercise();
        ExerciseRepository repository = exercises();
        when(repository.findAllById(List.of(1L, 2L))).thenReturn(List.of(existing));
        ExerciseController controller = controller(repository);

        assertThatThrownBy(() -> controller.deactivateMany(new ExerciseController.BulkDeactivateRequest(List.of(1L, 2L))))
                .isInstanceOf(ApiException.class);

        assertThat(existing.isActive()).isTrue();
    }

    @Test
    void savesSeveralExerciseImagesAndKeepsTheFirstAsTheLegacyThumbnail() {
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        when(exercises.save(any(Exercise.class))).thenAnswer(invocation -> {
            Exercise exercise = invocation.getArgument(0);
            exercise.setId(42L);
            return exercise;
        });
        ExerciseController controller = new ExerciseController(
                exercises, mock(EquipmentRepository.class), mock(StoryMediaStorage.class),
                mock(ExerciseVideoTranscoder.class));
        List<String> images = List.of("https://example.test/first.jpg", "https://example.test/second.jpg");

        ExerciseDto created = controller.create(new ExerciseController.ExerciseRequest(
                "Press banca", MuscleGroup.CHEST, Mechanic.COMPOUND, "Barra", null, null, null,
                null, null, images.get(0), images, null, true));

        assertThat(created.imageUrl()).isEqualTo(images.get(0));
        assertThat(created.imageUrls()).containsExactlyElementsOf(images);
    }

    @Test
    void acceptsUploadedExercisePhotosUpToTheExistingWorkoutImageLimit() {
        String upload = "data:image/jpeg;base64,"
                + java.util.Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_UPLOAD_BYTES + 1]);
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        when(exercises.save(any(Exercise.class))).thenAnswer(invocation -> invocation.getArgument(0));
        ExerciseController controller = new ExerciseController(
                exercises, mock(EquipmentRepository.class), mock(StoryMediaStorage.class),
                mock(ExerciseVideoTranscoder.class));

        ExerciseDto created = controller.create(new ExerciseController.ExerciseRequest(
                "Press banca", MuscleGroup.CHEST, Mechanic.COMPOUND, "Barra", null, null, null,
                null, null, upload, List.of(upload), null, true));

        assertThat(created.imageUrl()).isEqualTo(upload);
    }

    @Test
    void storesTheCompressedVideoReturnedByTheTranscoder() {
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        StoryMediaStorage storage = mock(StoryMediaStorage.class);
        ExerciseVideoTranscoder transcoder = mock(ExerciseVideoTranscoder.class);
        Exercise exercise = new Exercise();
        exercise.setId(42L);
        when(exercises.findById(42L)).thenReturn(java.util.Optional.of(exercise));
        byte[] source = new byte[] {0, 0, 0, 8, 'f', 't', 'y', 'p'};
        byte[] optimized = new byte[] {0, 0, 0, 8, 'f', 't', 'y', 'p', 1};
        when(transcoder.compress(source, "video/quicktime"))
                .thenReturn(new ExerciseVideoTranscoder.TranscodedVideo(optimized, "video/mp4", "mp4"));
        ExerciseController controller = new ExerciseController(
                exercises, mock(EquipmentRepository.class), storage, transcoder);
        MockMultipartFile video = new MockMultipartFile("video", "clip.mov", "video/quicktime", source);

        controller.uploadVideo(42L, video);

        verify(storage).upload(org.mockito.ArgumentMatchers.matches("exercise-videos/[^/]+\\.mp4"),
                org.mockito.ArgumentMatchers.eq(optimized), org.mockito.ArgumentMatchers.eq("video/mp4"));
        verify(exercises).findById(42L);
    }

    private static ExerciseRepository exercises() {
        return mock(ExerciseRepository.class);
    }

    private static ExerciseController controller(ExerciseRepository exercises) {
        return new ExerciseController(
                exercises, mock(EquipmentRepository.class), mock(StoryMediaStorage.class),
                mock(ExerciseVideoTranscoder.class));
    }
}
