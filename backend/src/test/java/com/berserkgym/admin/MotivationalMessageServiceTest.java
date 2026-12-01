package com.berserkgym.admin;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;

class MotivationalMessageServiceTest {

    @Test
    void selectsRandomlyFromActiveMessages() {
        MotivationalMessageRepository messages = mock(MotivationalMessageRepository.class);
        List<MotivationalMessage> active = List.of(message("Entrena con propósito"),
                message("Cada día cuenta"), message("Supérate hoy"), message("La disciplina construye"));
        Set<String> registered = active.stream().map(MotivationalMessage::getText).collect(Collectors.toSet());
        when(messages.findAllByActiveTrueOrderById()).thenReturn(active);
        MotivationalMessageService service = new MotivationalMessageService(messages);

        Set<String> selected = IntStream.range(0, 100)
                .mapToObj(index -> service.dailyMessage())
                .collect(Collectors.toSet());

        assertThat(registered).containsAll(selected);
        assertThat(selected).hasSizeGreaterThan(1);
    }

    private static MotivationalMessage message(String text) {
        MotivationalMessage message = new MotivationalMessage();
        message.setText(text);
        message.setActive(true);
        return message;
    }
}
