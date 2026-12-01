package com.berserkgym.admin;

import com.berserkgym.common.ApiException;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MotivationalMessageService {

    private final MotivationalMessageRepository messages;

    public MotivationalMessageService(MotivationalMessageRepository messages) {
        this.messages = messages;
    }

    @Transactional(readOnly = true)
    public String dailyMessage() {
        List<MotivationalMessage> active = messages.findAllByActiveTrueOrderById();
        if (active.isEmpty()) {
            throw new IllegalStateException("Debe existir al menos un mensaje motivacional activo");
        }
        return active.get(ThreadLocalRandom.current().nextInt(active.size())).getText();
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
