package com.berserkgym.auth;

import com.berserkgym.common.ApiException;
import jakarta.mail.MessagingException;
import jakarta.mail.Message;
import jakarta.mail.Session;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeBodyPart;
import jakarta.mail.internet.MimeMessage;
import jakarta.mail.internet.MimeMultipart;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * Envío real de mensajes:
 * <ul>
 *   <li><b>Email</b> por Gmail API si se definen las credenciales OAuth de Gmail.</li>
 *   <li><b>SMS</b> por la API REST de Twilio si se definen sus tres variables.</li>
 * </ul>
 * La recuperación por correo falla explícitamente si Gmail API no está disponible.
 */
@Component
public class DefaultMessageSender implements MessageSender {

    private static final Logger log = LoggerFactory.getLogger(DefaultMessageSender.class);
    private static final URI GOOGLE_TOKEN_URI = URI.create("https://oauth2.googleapis.com/token");
    private static final URI GMAIL_SEND_URI = URI.create("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");

    private final String gmailClientId;
    private final String gmailClientSecret;
    private final String gmailRefreshToken;
    private final String gmailSender;
    private final JsonMapper objectMapper;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public DefaultMessageSender(@Value("${berserk.mail.gmail-client-id:}") String gmailClientId,
                                @Value("${berserk.mail.gmail-client-secret:}") String gmailClientSecret,
                                @Value("${berserk.mail.gmail-refresh-token:}") String gmailRefreshToken,
                                @Value("${berserk.mail.gmail-sender:}") String gmailSender,
                                @Value("${berserk.sms.twilio-account-sid:}") String twilioSid,
                                @Value("${berserk.sms.twilio-auth-token:}") String twilioToken,
                                @Value("${berserk.sms.twilio-from:}") String twilioFrom,
                                JsonMapper objectMapper) {
        this.gmailClientId = gmailClientId;
        this.gmailClientSecret = gmailClientSecret;
        this.gmailRefreshToken = gmailRefreshToken;
        this.gmailSender = gmailSender;
        this.objectMapper = objectMapper;
        this.twilioSid = twilioSid;
        this.twilioToken = twilioToken;
        this.twilioFrom = twilioFrom;
        if (emailEnabled()) {
            log.info("Email configurado vía Gmail API");
        } else {
            log.warn("Email no configurado (GMAIL_CLIENT_ID, GMAIL_CLIENT_SECRET, GMAIL_REFRESH_TOKEN y GMAIL_SENDER).");
        }
        if (smsEnabled()) {
            log.info("SMS configurado vía Twilio");
        } else {
            log.warn("SMS no configurado (TWILIO_*): los SMS no se entregarán.");
        }
    }

    @Override
    public boolean smsEnabled() {
        return !twilioSid.isBlank() && !twilioToken.isBlank() && !twilioFrom.isBlank();
    }

    @Override
    public boolean emailEnabled() {
        return !gmailClientId.isBlank() && !gmailClientSecret.isBlank()
                && !gmailRefreshToken.isBlank() && !gmailSender.isBlank();
    }

    @Override
    public void sendEmail(String to, String subject, String text, String html) {
        if (!emailEnabled() || to == null || to.isBlank()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_NOT_CONFIGURED",
                    "La recuperación por correo no está configurada. Contacta al administrador.");
        }
        try {
            String accessToken = refreshGoogleAccessToken();
            String rawMessage = encodeMimeMessage(to, subject, text, html);
            String body = objectMapper.writeValueAsString(Map.of("raw", rawMessage));
            HttpRequest request = HttpRequest.newBuilder(GMAIL_SEND_URI)
                    .timeout(Duration.ofSeconds(15))
                    .header("Authorization", "Bearer " + accessToken)
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Gmail API rechazó el envío (HTTP {}). Detalle: {}",
                        response.statusCode(), googleErrorDetails(response.body()));
                throw emailDeliveryFailed();
            }
        } catch (IOException | MessagingException | JacksonException e) {
            log.error("No se pudo preparar o enviar el correo ({})", e.getClass().getSimpleName());
            throw emailDeliveryFailed();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.error("Se interrumpió el envío de correo.");
            throw emailDeliveryFailed();
        }
    }

    private String refreshGoogleAccessToken() throws IOException, InterruptedException {
        String form = "client_id=" + enc(gmailClientId)
                + "&client_secret=" + enc(gmailClientSecret)
                + "&refresh_token=" + enc(gmailRefreshToken)
                + "&grant_type=refresh_token";
        HttpRequest request = HttpRequest.newBuilder(GOOGLE_TOKEN_URI)
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.error("Google OAuth rechazó la renovación del token (HTTP {}). Detalle: {}",
                    response.statusCode(), googleErrorDetails(response.body()));
            throw emailDeliveryFailed();
        }
        JsonNode tokenResponse = objectMapper.readTree(response.body());
        JsonNode accessToken = tokenResponse == null ? null : tokenResponse.get("access_token");
        if (accessToken == null || accessToken.asText().isBlank()) {
            log.error("Google OAuth no devolvió un token de acceso.");
            throw emailDeliveryFailed();
        }
        return accessToken.asText();
    }

    String googleErrorDetails(String responseBody) {
        try {
            JsonNode error = objectMapper.readTree(responseBody).path("error");
            if (error.isMissingNode() || error.isNull()) return "Google no incluyó detalles";

            String status = error.path("status").asText("");
            String reason = error.path("errors").path(0).path("reason").asText("");
            String message = error.path("message").asText("");
            String details = String.join(" · ", java.util.stream.Stream.of(status, reason, message)
                    .filter(value -> !value.isBlank())
                    .toList());
            String safeDetails = details.replaceAll("[\\r\\n\\t]", " ");
            return safeDetails.isBlank()
                    ? "Google no incluyó detalles"
                    : safeDetails.substring(0, Math.min(safeDetails.length(), 400));
        } catch (JacksonException e) {
            return "Google devolvió una respuesta de error no JSON";
        }
    }

    private String encodeMimeMessage(String to, String subject, String text, String html)
            throws MessagingException, IOException {
        MimeMessage message = new MimeMessage(Session.getInstance(new Properties()));
        message.setFrom(new InternetAddress(gmailSender));
        message.setRecipients(Message.RecipientType.TO, InternetAddress.parse(to, false));
        message.setSubject(subject, StandardCharsets.UTF_8.name());
        MimeMultipart alternative = new MimeMultipart("alternative");
        MimeBodyPart textPart = new MimeBodyPart();
        textPart.setText(text, StandardCharsets.UTF_8.name());
        alternative.addBodyPart(textPart);
        MimeBodyPart htmlPart = new MimeBodyPart();
        htmlPart.setContent(html, "text/html; charset=UTF-8");
        alternative.addBodyPart(htmlPart);
        message.setContent(alternative);
        message.saveChanges();
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        message.writeTo(output);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(output.toByteArray());
    }

    private static ApiException emailDeliveryFailed() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "EMAIL_DELIVERY_FAILED",
                "No pudimos enviar el correo. Verifica la configuración de Gmail e intenta de nuevo.");
    }

    @Override
    public void sendSms(String phone, String text) {
        if (!smsEnabled()) {
            log.info("[SMS simulado] mensaje no entregado (Twilio no configurado).");
            return;
        }
        String sender = twilioFrom.startsWith("MG") ? "MessagingServiceSid" : "From";
        String form = "To=" + enc(phone) + "&" + sender + "=" + enc(twilioFrom) + "&Body=" + enc(text);
        String auth = Base64.getEncoder().encodeToString((twilioSid + ":" + twilioToken).getBytes(StandardCharsets.UTF_8));
        HttpRequest req = HttpRequest.newBuilder(URI.create("https://api.twilio.com/2010-04-01/Accounts/" + twilioSid + "/Messages.json"))
                .timeout(Duration.ofSeconds(15))
                .header("Authorization", "Basic " + auth)
                .header("Content-Type", "application/x-www-form-urlencoded")
                .POST(HttpRequest.BodyPublishers.ofString(form))
                .build();
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() >= 300) {
                log.error("Twilio rechazó el SMS (HTTP {}).", res.statusCode());
            }
        } catch (Exception e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.error("No se pudo enviar SMS por Twilio ({}).", e.getClass().getSimpleName());
        }
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
