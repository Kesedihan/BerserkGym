package com.berserkgym.auth;

import com.berserkgym.whatsapp.WahaClient;
import com.berserkgym.whatsapp.WahaDeliveryException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Properties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.stereotype.Component;

/**
 * Envío real de mensajes:
 * <ul>
 *   <li><b>Email</b> por SMTP si se define {@code MAIL_HOST} (Gmail, SendGrid, Brevo, Mailgun...).</li>
 *   <li><b>SMS</b> por la API REST de Twilio si se definen sus tres variables.</li>
 *   <li><b>WhatsApp</b> por WAHA cuando la integración está habilitada y el usuario consintió.</li>
 * </ul>
 * Lo que no esté configurado se escribe en el log (útil en desarrollo).
 */
@Component
public class DefaultMessageSender implements MessageSender {

    private static final Logger log = LoggerFactory.getLogger(DefaultMessageSender.class);

    private final JavaMailSenderImpl mail;
    private final String mailFrom;
    private final String twilioSid;
    private final String twilioToken;
    private final String twilioFrom;
    private final WahaClient waha;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public DefaultMessageSender(@Value("${berserk.mail.host:}") String host,
                                @Value("${berserk.mail.port:587}") int port,
                                @Value("${berserk.mail.username:}") String username,
                                @Value("${berserk.mail.password:}") String password,
                                @Value("${berserk.mail.from:}") String from,
                                @Value("${berserk.sms.twilio-account-sid:}") String twilioSid,
                                @Value("${berserk.sms.twilio-auth-token:}") String twilioToken,
                                @Value("${berserk.sms.twilio-from:}") String twilioFrom,
                                WahaClient waha) {
        if (host.isBlank()) {
            this.mail = null;
            log.warn("Email no configurado (MAIL_HOST vacío): los correos solo se escribirán en el log.");
        } else {
            JavaMailSenderImpl m = new JavaMailSenderImpl();
            m.setHost(host);
            m.setPort(port);
            m.setDefaultEncoding("UTF-8");
            if (!username.isBlank()) {
                m.setUsername(username);
                m.setPassword(password);
            }
            Properties p = m.getJavaMailProperties();
            p.put("mail.smtp.auth", String.valueOf(!username.isBlank()));
            if (port == 465) {
                p.put("mail.smtp.ssl.enable", "true");
            } else {
                p.put("mail.smtp.starttls.enable", "true");
            }
            p.put("mail.smtp.connectiontimeout", "10000");
            p.put("mail.smtp.timeout", "10000");
            p.put("mail.smtp.writetimeout", "10000");
            this.mail = m;
            log.info("Email configurado vía SMTP {}:{}", host, port);
        }
        this.mailFrom = from.isBlank() ? username : from;
        this.twilioSid = twilioSid;
        this.twilioToken = twilioToken;
        this.twilioFrom = twilioFrom;
        this.waha = waha;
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
        return mail != null;
    }

    @Override
    public boolean whatsappEnabled() {
        return waha.isEnabled();
    }

    @Override
    public boolean sendWhatsApp(String phone, String text) {
        if (!whatsappEnabled()) {
            return false;
        }
        try {
            waha.sendText(phone, text);
            return true;
        } catch (WahaDeliveryException ex) {
            log.warn("No se pudo enviar el mensaje transaccional por WhatsApp ({})", ex.getErrorCode());
            return false;
        } catch (IllegalArgumentException ex) {
            log.warn("No se pudo enviar el mensaje transaccional por WhatsApp: número inválido.");
            return false;
        }
    }

    @Override
    public void sendEmail(String to, String subject, String text) {
        if (mail == null || to == null) {
            log.info("[Email simulado] mensaje no entregado (SMTP no configurado).");
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(mailFrom);
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(text);
            mail.send(msg);
        } catch (Exception e) {
            log.error("No se pudo enviar correo ({}).", e.getClass().getSimpleName());
        }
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
