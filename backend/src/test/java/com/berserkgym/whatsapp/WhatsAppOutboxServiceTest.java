package com.berserkgym.whatsapp;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.berserkgym.user.User;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class WhatsAppOutboxServiceTest {

    private WhatsAppOutboxRepository repository;
    private WhatsAppOutboxService service;

    @BeforeEach
    void setUp() {
        repository = mock(WhatsAppOutboxRepository.class);
        service = new WhatsAppOutboxService(repository,
                new WhatsAppProperties(true, "http://localhost:3000", "test-key", "default", 3, 5000, 1000),
                Clock.fixed(Instant.parse("2026-11-24T12:00:00Z"), ZoneOffset.UTC));
    }

    @Test
    void queuesOnlyForConsentingUsersAndNormalizesTheirPhone() {
        User user = new User();
        user.setId(7L);
        user.setPhone("300 123 4567");
        user.setWhatsappOptIn(true);

        assertThat(service.enqueue(user, "PAYMENT_REMINDER", "Reminder"))
                .isEqualTo(WhatsAppOutboxService.EnqueueResult.QUEUED);

        ArgumentCaptor<WhatsAppOutboxMessage> captor = ArgumentCaptor.forClass(WhatsAppOutboxMessage.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getPhone()).isEqualTo("+573001234567");
        assertThat(captor.getValue().getChatId()).isEqualTo("573001234567@c.us");
        assertThat(captor.getValue().getStatus()).isEqualTo(WhatsAppOutboxStatus.PENDING);
    }

    @Test
    void doesNotQueueWhenUserHasNotConsented() {
        User user = new User();
        user.setId(7L);
        user.setPhone("+573001234567");

        assertThat(service.enqueue(user, "PAYMENT_REMINDER", "Reminder"))
                .isEqualTo(WhatsAppOutboxService.EnqueueResult.NO_CONSENT);

        verify(repository, never()).save(any());
    }

    @Test
    void recordsInvalidNumberAsFailedWithoutRetainingMessage() {
        User user = new User();
        user.setId(7L);
        user.setPhone("+34612345678");
        user.setWhatsappOptIn(true);
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        assertThat(service.enqueue(user, "PAYMENT_REMINDER", "Sensitive body"))
                .isEqualTo(WhatsAppOutboxService.EnqueueResult.INVALID_PHONE);

        ArgumentCaptor<WhatsAppOutboxMessage> captor = ArgumentCaptor.forClass(WhatsAppOutboxMessage.class);
        verify(repository).save(captor.capture());
        assertThat(captor.getValue().getStatus()).isEqualTo(WhatsAppOutboxStatus.FAILED);
        assertThat(captor.getValue().getLastError()).isEqualTo("INVALID_COLOMBIAN_MOBILE");
        assertThat(captor.getValue().getMessage()).isNull();
    }

    @Test
    void doesNotQueueWhenIntegrationIsDisabled() {
        WhatsAppOutboxService disabled = new WhatsAppOutboxService(repository,
                new WhatsAppProperties(false, "http://localhost:3000", "", "default", 3, 5000, 1000),
                Clock.systemUTC());
        User user = new User();
        user.setPhone("+573001234567");
        user.setWhatsappOptIn(true);

        assertThat(disabled.enqueue(user, "PAYMENT_REMINDER", "Reminder"))
                .isEqualTo(WhatsAppOutboxService.EnqueueResult.DISABLED);

        verify(repository, never()).save(any());
    }

    @Test
    void retriesTransientFailuresThreeTimesThenMarksTheMessageFailed() {
        WhatsAppOutboxMessage message = new WhatsAppOutboxMessage();
        message.setId(11L);
        message.setMessage("Reminder");
        when(repository.findById(11L)).thenReturn(java.util.Optional.of(message));

        service.recordFailure(11L, "NETWORK_ERROR", true);
        assertThat(message.getStatus()).isEqualTo(WhatsAppOutboxStatus.PENDING);
        assertThat(message.getRetryCount()).isEqualTo(1);

        service.recordFailure(11L, "NETWORK_ERROR", true);
        service.recordFailure(11L, "NETWORK_ERROR", true);
        assertThat(message.getStatus()).isEqualTo(WhatsAppOutboxStatus.PENDING);
        assertThat(message.getRetryCount()).isEqualTo(3);

        service.recordFailure(11L, "NETWORK_ERROR", true);
        assertThat(message.getStatus()).isEqualTo(WhatsAppOutboxStatus.FAILED);
        assertThat(message.getMessage()).isNull();
    }
}
