package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import com.berserkgym.common.ImageDataUrls;
import com.berserkgym.equipment.EquipmentRepository;
import com.berserkgym.social.StoryMediaStorage;
import java.util.List;
import org.junit.jupiter.api.Test;

class ExerciseControllerTest {

    @Test
    void savesSeveralExerciseImagesAndKeepsTheFirstAsTheLegacyThumbnail() {
        ExerciseRepository exercises = mock(ExerciseRepository.class);
        when(exercises.save(any(Exercise.class))).thenAnswer(invocation -> {
            Exercise exercise = invocation.getArgument(0);
            exercise.setId(42L);
            return exercise;
        });
        ExerciseController controller = new ExerciseController(
                exercises, mock(EquipmentRepository.class), mock(StoryMediaStorage.class));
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
                exercises, mock(EquipmentRepository.class), mock(StoryMediaStorage.class));

        ExerciseDto created = controller.create(new ExerciseController.ExerciseRequest(
                "Press banca", MuscleGroup.CHEST, Mechanic.COMPOUND, "Barra", null, null, null,
                null, null, upload, List.of(upload), null, true));

        assertThat(created.imageUrl()).isEqualTo(upload);
    }
}
