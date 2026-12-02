package com.berserkgym.notification;

import com.berserkgym.common.AppProperties;
import com.google.auth.oauth2.GoogleCredentials;
import com.google.auth.oauth2.ServiceAccountCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.BatchResponse;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.MulticastMessage;
import java.io.FileInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

/**
 * Usa Firebase Cloud Messaging. En desarrollo sin credenciales registra el estado como no configurado;
 * producción requiere una cuenta de servicio válida.
 */
@Configuration
public class PushConfig {

    private static final Logger log = LoggerFactory.getLogger(PushConfig.class);

    @Bean
    public PushSender pushSender(AppProperties props, Environment environment) throws IOException {
        String path = props.push() == null ? null : props.push().fcmCredentialsPath();
        if (path == null || path.isBlank()) {
            if (environment.acceptsProfiles(Profiles.of("prod"))) {
                throw new IllegalStateException("FCM_CREDENTIALS_PATH es obligatorio en el perfil prod");
            }
            log.warn("FCM no configurado (FCM_CREDENTIALS_PATH vacío): las notificaciones push solo se registrarán en el log.");
            return (tokens, title, body, data) -> {
                log.info("[Push simulado] {} dispositivo(s) · {} · {}", tokens.size(), title, body);
                return PushDeliveryResult.skippedUnconfigured();
            };
        }
        FirebaseApp app;
        try (var in = new FileInputStream(path)) {
            GoogleCredentials credentials = GoogleCredentials.fromStream(in);
            if (!(credentials instanceof ServiceAccountCredentials serviceAccount)
                    || serviceAccount.getProjectId() == null || serviceAccount.getProjectId().isBlank()) {
                throw new IllegalStateException("FCM_CREDENTIALS_PATH debe apuntar a una cuenta de servicio Firebase válida");
            }
            app = FirebaseApp.initializeApp(FirebaseOptions.builder().setCredentials(credentials).build(), "berserkgym");
        } catch (IOException error) {
            if (environment.acceptsProfiles(Profiles.of("prod"))) {
                throw new IllegalStateException("No se pudieron cargar las credenciales FCM requeridas en prod", error);
            }
            throw error;
        }
        FirebaseMessaging messaging = FirebaseMessaging.getInstance(app);
        log.info("FCM configurado: las notificaciones push se enviarán a dispositivos reales.");
        return (tokens, title, body, data) -> {
            if (tokens.isEmpty()) {
                return PushDeliveryResult.noSubscriptions();
            }
            List<String> invalid = new ArrayList<>();
            try {
                MulticastMessage msg = MulticastMessage.builder()
                        .addAllTokens(tokens)
                        .setNotification(com.google.firebase.messaging.Notification.builder().setTitle(title).setBody(body).build())
                        .putAllData(data)
                        .build();
                BatchResponse res = messaging.sendEachForMulticast(msg);
                for (int i = 0; i < res.getResponses().size(); i++) {
                    var r = res.getResponses().get(i);
                    if (!r.isSuccessful() && r.getException() != null
                            && (r.getException().getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED
                            || r.getException().getMessagingErrorCode() == MessagingErrorCode.INVALID_ARGUMENT)) {
                        invalid.add(tokens.get(i));
                    }
                }
                return res.getSuccessCount() > 0
                        ? PushDeliveryResult.sent(invalid)
                        : PushDeliveryResult.failed(invalid);
            } catch (Exception e) {
                log.error("Error enviando push FCM", e);
                return PushDeliveryResult.failed(invalid);
            }
        };
    }
}
