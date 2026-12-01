package com.berserkgym.notification;

import com.berserkgym.common.AppProperties;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.whatsapp.WhatsAppLinkBuilder;
import com.berserkgym.whatsapp.WhatsAppReminderTemplateService;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class MembershipExpiryReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(MembershipExpiryReminderScheduler.class);
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("d 'de' MMMM", Locale.forLanguageTag("es-CO"));

    private final UserRepository users;
    private final NotificationService notifications;
    private final MembershipExpiryReminderRepository dispatches;
    private final WhatsAppReminderTemplateService reminderTemplate;
    private final SubscriptionService subscriptions;
    private final Clock clock;
    private final ZoneId zone;

    public MembershipExpiryReminderScheduler(UserRepository users, NotificationService notifications,
                                             MembershipExpiryReminderRepository dispatches,
                                             WhatsAppReminderTemplateService reminderTemplate,
                                             SubscriptionService subscriptions, Clock clock, AppProperties properties) {
        this.users = users;
        this.notifications = notifications;
        this.dispatches = dispatches;
        this.reminderTemplate = reminderTemplate;
        this.subscriptions = subscriptions;
        this.clock = clock;
        this.zone = ZoneId.of(properties.timezone());
    }

    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 0 8 * * *", zone = "${berserk.timezone:America/Bogota}")
    @Transactional
    public void sendDueReminders() {
        LocalDate today = LocalDate.now(clock.withZone(zone));
        List<User> staff = users.findByRoleInAndEnabledTrue(List.of(Role.ADMIN, Role.RECEPTION));
        if (staff.isEmpty()) {
            log.warn("No hay cuentas habilitadas de Admin o Recepción para recibir avisos de vencimiento.");
        }
        sendForExpiry(today.plusDays(5), staff);
    }

    private void sendForExpiry(LocalDate expiresAt, List<User> staff) {
        for (User member : users.findByPlanExpiresAtAndEnabledTrue(expiresAt)) {
            if (!member.hasAthleteAccess() || !dispatches.claim(member.getId(), expiresAt, "FIVE_DAYS")) {
                continue;
            }

            String date = DATE_FORMAT.format(expiresAt);
            String planDetail = "tu plan vence el " + date;
            String memberTitle = "Tu membresía vence en 5 días";
            String memberBody = "Hola " + member.getNickname() + ", tu membresía de BerserkGym vence el "
                    + date + ", en 5 días. Renueva en recepción para seguir entrenando.";
            if (!subscriptions.sendReminder(member, memberTitle, memberBody)) {
                dispatches.release(member.getId(), expiresAt, "FIVE_DAYS");
                log.warn("No se marcó como enviado el recordatorio de vencimiento para el socio {} porque no hubo entrega push real.",
                        member.getId());
                continue;
            }

            String actionUrl = member.isWhatsappOptIn()
                    ? WhatsAppLinkBuilder.build(member.getPhone(), reminderTemplate.render(member, planDetail))
                    : null;
            String body = member.getNickname() + " · " + planDetail + ". "
                    + (actionUrl != null
                    ? "Abre WhatsApp para revisar y enviar el mensaje."
                    : member.isWhatsappOptIn()
                    ? "No se pudo generar el enlace; revisa el teléfono del socio."
                    : "No aceptó mensajes por WhatsApp; contacta por otro medio.");

            for (User recipient : staff) {
                notifications.notify(recipient, NotificationType.MEMBERSHIP_EXPIRY_ALERT,
                        "Plan vence en 5 días", body, true, actionUrl);
            }
        }
    }
}
