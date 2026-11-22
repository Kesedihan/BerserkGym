package com.berserkgym.notification;

import java.util.List;
import java.util.Map;

public interface PushSender {

    /**
     * Envía una notificación push a los tokens indicados.
     *
     * @return tokens que el proveedor reporta como inválidos (se eliminan de la base de datos).
     */
    List<String> send(List<String> tokens, String title, String body, Map<String, String> data);
}
