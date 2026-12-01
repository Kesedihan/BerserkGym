package com.berserkgym.workout;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

import com.berserkgym.security.AuthUser;
import com.berserkgym.user.Role;
import com.berserkgym.workout.WorkoutDtos.CompleteWorkoutRequest;
import com.berserkgym.workout.WorkoutDtos.WorkoutCompleted;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

class WorkoutControllerTest {

    @Test
    void completedMutationReplayReturnsOkAndOriginalResult() {
        WorkoutService service = mock(WorkoutService.class);
        WorkoutController controller = new WorkoutController(service);
        UUID mutationId = UUID.randomUUID();
        CompleteWorkoutRequest request = new CompleteWorkoutRequest(null, null, null, null, null, null,
                List.of(), null, mutationId);
        WorkoutCompleted original = new WorkoutCompleted(24L, 800.0, 30, 20, null, false, null,
                List.of(), null, List.of());
        when(service.completion(7L, mutationId)).thenReturn(Optional.of(original));

        ResponseEntity<WorkoutCompleted> response = controller.complete(new AuthUser(7L, Role.USER), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isEqualTo(original);
        verify(service, never()).complete(7L, request);
    }

    @Test
    void newWorkoutReturnsCreated() {
        WorkoutService service = mock(WorkoutService.class);
        WorkoutController controller = new WorkoutController(service);
        CompleteWorkoutRequest request = new CompleteWorkoutRequest(null, null, null, null, null, null,
                List.of(), null, null);
        WorkoutCompleted created = new WorkoutCompleted(25L, 800.0, 30, 20, null, false, null,
                List.of(), null, List.of());
        when(service.complete(7L, request)).thenReturn(created);

        ResponseEntity<WorkoutCompleted> response = controller.complete(new AuthUser(7L, Role.USER), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isEqualTo(created);
    }
}
