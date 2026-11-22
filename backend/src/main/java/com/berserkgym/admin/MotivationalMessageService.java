package com.berserkgym.admin;

import com.berserkgym.common.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MotivationalMessageService {

    private final MotivationalMessageRepository messages;
    private final Clock clock;

    public MotivationalMessageService(MotivationalMessageRepository messages, Clock clock) {
        this.messages = messages;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public String dailyMessage() {
        List<MotivationalMessage> active = messages.findAllByActiveTrueOrderById();
        if (active.isEmpty()) {
            throw new IllegalStateException("Debe existir al menos un mensaje motivacional activo");
        }
        int index = Math.floorMod(LocalDate.now(clock).getDayOfYear(), active.size());
        return active.get(index).getText();
    }

    public void ensureActiveMessageRemains(boolean wasActive, boolean willBeActive) {
        if (wasActive && !willBeActive && messages.countByActiveTrue() <= 1) {
            throw ApiException.badRequest("LAST_MOTIVATION", "Debe quedar al menos un mensaje motivacional activo");
        }
    }

    public void ensureAnotherActiveMessageRemains(boolean wasActive) {
        if (wasActive && messages.countByActiveTrue() <= 1) {
            throw ApiException.badRequest("LAST_MOTIVATION", "Debe quedar al menos un mensaje motivacional activo");
        }
    }
}
