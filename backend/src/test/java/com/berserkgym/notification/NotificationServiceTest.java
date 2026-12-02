package com.berserkgym.notification;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class NotificationServiceTest {

    @Test
    void storesInAppNotificationWithItsActionUrl() {
        NotificationRepository repository = mock(NotificationRepository.class);
        NotificationService service = new NotificationService(repository,
                Clock.fixed(Instant.parse("2026-03-10T12:00:00Z"), ZoneOffset.UTC));
        User user = new User();
        user.setId(7L);

        service.notify(user, NotificationType.ROUTINE_ASSIGNED, "Nueva rutina", "Tu entrenador te asignó una rutina.",
                "/train");

        ArgumentCaptor<Notification> captured = ArgumentCaptor.forClass(Notification.class);
        verify(repository).save(captured.capture());
        Notification notification = captured.getValue();
        assertThat(notification.getUser()).isSameAs(user);
        assertThat(notification.getType()).isEqualTo(NotificationType.ROUTINE_ASSIGNED);
        assertThat(notification.getTitle()).isEqualTo("Nueva rutina");
        assertThat(notification.getBody()).isEqualTo("Tu entrenador te asignó una rutina.");
        assertThat(notification.getActionUrl()).isEqualTo("/train");
        assertThat(notification.getCreatedAt()).isEqualTo(Instant.parse("2026-03-10T12:00:00Z"));
    }

    @Test
    void markAllReadAndClearOperateOnTheInAppCenter() {
        NotificationRepository repository = mock(NotificationRepository.class);
        NotificationService service = new NotificationService(repository, Clock.systemUTC());

        service.markAllRead(7L);
        service.clear(7L);

        verify(repository).markAllRead(7L);
        verify(repository).deleteAllByUserId(7L);
    }
}
