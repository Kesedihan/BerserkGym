package com.berserkgym.auth;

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
 *   <li><b>SMS</b> por la API REST de Twilio si se definen {@code TWILIO_ACCOUNT_SID}, {@code TWILIO_AUTH_TOKEN}
 *       y {@code TWILIO_FROM} (número o Messaging Service SID {@code MG...}).</li>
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
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();

    public DefaultMessageSender(@Value("${berserk.mail.host:}") String host,
                                @Value("${berserk.mail.port:587}") int port,
                                @Value("${berserk.mail.username:}") String username,
                                @Value("${berserk.mail.password:}") String password,
                                @Value("${berserk.mail.from:}") String from,
                                @Value("${berserk.sms.twilio-account-sid:}") String twilioSid,
                                @Value("${berserk.sms.twilio-auth-token:}") String twilioToken,
                                @Value("${berserk.sms.twilio-from:}") String twilioFrom) {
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
        if (smsEnabled()) {
            log.info("SMS configurado vía Twilio");
        } else {
            log.warn("SMS no configurado (TWILIO_*): los SMS solo se escribirán en el log.");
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
    public void sendEmail(String to, String subject, String text) {
        if (mail == null || to == null) {
            log.info("[Email simulado] para {} · {}: {}", to, subject, text);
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
            log.error("No se pudo enviar el correo a {}", to, e);
        }
    }

    @Override
    public void sendSms(String phone, String text) {
        if (!smsEnabled()) {
            log.info("[SMS simulado] para {}: {}", phone, text);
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
                log.error("Twilio rechazó el SMS a {} ({}): {}", phone, res.statusCode(), res.body());
            }
        } catch (Exception e) {
            if (e instanceof InterruptedException) {
                Thread.currentThread().interrupt();
            }
            log.error("No se pudo enviar el SMS a {}", phone, e);
        }
    }

    private static String enc(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }
}
