package com.berserkgym.notification;

import java.util.List;
import java.util.Map;

public interface PushSender {

    /**
     * Envía una notificación push a los tokens indicados.
     *
     * @return resultado de entrega y tokens inválidos que deben eliminarse.
     */
    PushDeliveryResult send(List<String> tokens, String title, String body, Map<String, String> data);
}
