package com.berserkgym.notification;

import com.berserkgym.common.AppProperties;
import java.io.IOException;
import java.security.GeneralSecurityException;
import java.security.Security;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ExecutionException;
import org.bouncycastle.jce.provider.BouncyCastleProvider;
import org.jose4j.lang.JoseException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

@Configuration
public class WebPushConfig {

    private static final Logger log = LoggerFactory.getLogger(WebPushConfig.class);

    @Bean
    public WebPushSender webPushSender(AppProperties properties, JsonMapper mapper) throws GeneralSecurityException {
        AppProperties.Push push = properties.push();
        String publicKey = push == null ? null : push.vapidPublicKey();
        String privateKey = push == null ? null : push.vapidPrivateKey();
        String subject = push == null ? null : push.vapidSubject();
        if (publicKey == null || publicKey.isBlank() || privateKey == null || privateKey.isBlank()) {
            log.warn("VAPID no configurado: los avisos Web Push solo se registrarán en el log.");
            return (subscriptions, title, body, data) -> {
                log.info("[Web Push simulado] {} suscripción(es) · {}", subscriptions.size(), title);
                return PushDeliveryResult.skippedUnconfigured();
            };
        }
        if (subject == null || subject.isBlank()) {
            throw new IllegalStateException("VAPID_SUBJECT es obligatorio cuando se configuran las claves VAPID");
        }
        if (Security.getProvider(BouncyCastleProvider.PROVIDER_NAME) == null) {
            Security.addProvider(new BouncyCastleProvider());
        }
        nl.martijndwars.webpush.PushService pushService =
                new nl.martijndwars.webpush.PushService(publicKey, privateKey, subject);
        log.info("Web Push configurado con VAPID.");
        return (subscriptions, title, body, data) -> {
            if (subscriptions.isEmpty()) {
                return PushDeliveryResult.noSubscriptions();
            }
            Map<String, Object> payload = new HashMap<>();
            payload.put("title", title);
            payload.put("body", body == null ? "" : body);
            payload.put("icon", "/icons/pwa-icon-192.png");
            payload.put("url", data.getOrDefault("actionUrl", "/"));
            final byte[] encodedPayload;
            try {
                encodedPayload = mapper.writeValueAsBytes(payload);
            } catch (JacksonException e) {
                throw new IllegalStateException("No se pudo serializar la notificación Web Push", e);
            }

            List<String> invalid = new ArrayList<>();
            int successfulDeliveries = 0;
            boolean failed = false;
            for (DeviceToken subscription : subscriptions) {
                try {
                    var message = new nl.martijndwars.webpush.Notification(
                            subscription.getWebPushEndpoint(), subscription.getWebPushP256dh(),
                            subscription.getWebPushAuth(), encodedPayload);
                    var response = pushService.send(message);
                    int status = response.getStatusLine().getStatusCode();
                    if (status == 404 || status == 410) {
                        invalid.add(subscription.getWebPushEndpoint());
                        failed = true;
                    } else if (status >= 200 && status < 300) {
                        successfulDeliveries++;
                    } else {
                        failed = true;
                        log.warn("Web Push rechazado por el proveedor (HTTP {})", status);
                    }
                } catch (GeneralSecurityException | IOException | JoseException | ExecutionException e) {
                    failed = true;
                    log.error("Error enviando Web Push a una suscripción.", e);
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    failed = true;
                    log.error("Envío Web Push interrumpido.", e);
                    break;
                }
            }
            if (successfulDeliveries > 0) {
                return PushDeliveryResult.sent(invalid);
            }
            return failed ? PushDeliveryResult.failed(invalid) : PushDeliveryResult.noSubscriptions();
        };
    }
}
