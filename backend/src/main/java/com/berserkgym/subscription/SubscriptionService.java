package com.berserkgym.subscription;

import com.berserkgym.admin.MotivationalMessageService;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.AppProperties;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.User;
import com.berserkgym.whatsapp.WhatsAppOutboxService;
import com.berserkgym.whatsapp.WhatsAppReminderTemplateService;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SubscriptionService {

    private static final DateTimeFormatter DAY_MONTH = DateTimeFormatter.ofPattern("d 'de' MMMM", Locale.forLanguageTag("es"));

    private final AppProperties props;
    private final PaymentRepository payments;
    private final NotificationService notifications;
    private final WhatsAppOutboxService whatsappOutbox;
    private final MembershipPricingRepository pricing;
    private final MotivationalMessageService motivationalMessages;
    private final Clock clock;
    private final WhatsAppReminderTemplateService reminderTemplate;

    public SubscriptionService(AppProperties props, PaymentRepository payments, NotificationService notifications,
                               MembershipPricingRepository pricing, MotivationalMessageService motivationalMessages,
                               WhatsAppOutboxService whatsappOutbox, WhatsAppReminderTemplateService reminderTemplate,
                               Clock clock) {
        this.props = props;
        this.payments = payments;
        this.notifications = notifications;
        this.whatsappOutbox = whatsappOutbox;
        this.pricing = pricing;
        this.motivationalMessages = motivationalMessages;
        this.clock = clock;
        this.reminderTemplate = reminderTemplate;
    }

    public record SubscriptionView(SubscriptionStatus status, String planName, BigDecimal fee,
                                   MembershipTerm term, LocalDate expiresAt, Long daysLeft, String message) {}

    public int threshold() {
        return props.subscription().expiringThresholdDays();
    }

    public SubscriptionStatus status(User u) {
        return status(u.getPlanExpiresAt(), LocalDate.now(clock));
    }

    public SubscriptionStatus status(LocalDate expiresAt, LocalDate today) {
        if (expiresAt == null || expiresAt.isBefore(today)) {
            return SubscriptionStatus.EXPIRED;
        }
        long daysLeft = ChronoUnit.DAYS.between(today, expiresAt);
        return daysLeft <= threshold() ? SubscriptionStatus.EXPIRING : SubscriptionStatus.ACTIVE;
    }

    public SubscriptionView view(User u) {
        LocalDate today = LocalDate.now(clock);
        LocalDate exp = u.getPlanExpiresAt();
        SubscriptionStatus st = status(exp, today);
        Long daysLeft = exp == null ? null : ChronoUnit.DAYS.between(today, exp);
        String message = switch (st) {
            case ACTIVE -> motivationalMessages.dailyMessage();
            case EXPIRING -> daysLeft == 0 ? "Tu plan vence hoy" : "Tu plan vence en " + daysLeft + (daysLeft == 1 ? " día" : " días");
            case EXPIRED -> exp == null ? "Activa tu plan en recepción" : "Tu suscripción ha vencido";
        };
        return new SubscriptionView(st, u.getPlanName(), u.getMonthlyFee(), u.getMembershipTerm(), exp, daysLeft, message);
    }

    public String dailyMotivation() {
        return motivationalMessages.dailyMessage();
    }

    /** Registra la tarifa y extiende el plan desde su vencimiento actual, o desde hoy si ya venció. */
    @Transactional
    public Payment renew(User user, MembershipTerm term, PaymentMethod method, User admin) {
        if (term == MembershipTerm.CUSTOM) {
            throw ApiException.badRequest("CUSTOM_TERM_REQUIRES_PLAN", "Usa la asignación de plan personalizado");
        }
        LocalDate today = LocalDate.now(clock);
        LocalDate previous = user.getPlanExpiresAt();
        LocalDate base = previous != null && !previous.isBefore(today) ? previous : today.minusDays(1);
        LocalDate newExpiry = term.addTo(base);
        MembershipPricing rates = pricing.findById(1L).orElseThrow(() -> new IllegalStateException("No hay tarifas configuradas"));
        BigDecimal amount = rates.feeFor(term);
        Payment p = new Payment();
        p.setUser(user);
        p.setAmount(amount);
        p.setTerm(term);
        p.setMethod(method != null ? method : PaymentMethod.CASH);
        p.setPreviousExpiry(previous);
        p.setPeriodStart(base.plusDays(1));
        p.setPeriodEnd(newExpiry);
        p.setRegisteredBy(admin);
        p.setPaidAt(clock.instant());
        payments.save(p);
        p.setReference("REN-%d-%02d%02d-%d".formatted(today.getYear(), today.getMonthValue(), today.getDayOfMonth(), p.getId()));

        user.setPlanExpiresAt(newExpiry);
        user.setPlanName(rates.planNameFor(term));
        user.setMembershipTerm(term);
        user.setMonthlyFee(amount);

        String title = "Plan renovado";
        String body = "Tu suscripción está al día hasta el " + DAY_MONTH.format(newExpiry) + ". ¡A por más!";
        notifications.notify(user, NotificationType.PLAN_RENEWED, title, body, true);
        whatsappOutbox.enqueue(user, NotificationType.PLAN_RENEWED.name(), title + "\n" + body);
        return p;
    }

    @Transactional
    public Payment renewCustom(User user, String planName, BigDecimal amount, int durationDays,
                               PaymentMethod method, User admin) {
        LocalDate today = LocalDate.now(clock);
        LocalDate previous = user.getPlanExpiresAt();
        LocalDate base = previous != null && !previous.isBefore(today) ? previous : today.minusDays(1);
        LocalDate newExpiry = base.plusDays(durationDays);
        Payment payment = new Payment();
        payment.setUser(user);
        payment.setAmount(amount);
        payment.setTerm(MembershipTerm.CUSTOM);
        payment.setMethod(method != null ? method : PaymentMethod.CASH);
        payment.setPreviousExpiry(previous);
        payment.setPeriodStart(base.plusDays(1));
        payment.setPeriodEnd(newExpiry);
        payment.setRegisteredBy(admin);
        payment.setPaidAt(clock.instant());
        payments.save(payment);
        payment.setReference("REN-%d-%02d%02d-%d".formatted(
                today.getYear(), today.getMonthValue(), today.getDayOfMonth(), payment.getId()));

        user.setPlanExpiresAt(newExpiry);
        user.setPlanName(planName.trim());
        user.setMembershipTerm(MembershipTerm.CUSTOM);
        user.setMonthlyFee(amount);
        String title = "Plan personalizado asignado";
        String body = "Tu plan está activo hasta el " + DAY_MONTH.format(newExpiry) + ". ¡A por más!";
        notifications.notify(user, NotificationType.PLAN_RENEWED, title, body, true);
        whatsappOutbox.enqueue(user, NotificationType.PLAN_RENEWED.name(), title + "\n" + body);
        return payment;
    }

    /** RF-17: recordatorio push de pago. */
    @Transactional
    public void sendReminder(User user) {
        SubscriptionView v = view(user);
        String planDetail = v.expiresAt() == null
                ? "activa tu plan en recepción y empieza a sumar"
                : v.status() == SubscriptionStatus.EXPIRED
                ? "tu plan venció el " + DAY_MONTH.format(v.expiresAt())
                : "tu plan vence el " + DAY_MONTH.format(v.expiresAt());
        String body = v.expiresAt() == null
                ? user.getNickname() + ", activa tu plan en recepción y empieza a sumar."
                : v.status() == SubscriptionStatus.EXPIRED
                ? user.getNickname() + ", tu plan venció el " + DAY_MONTH.format(v.expiresAt()) + ". Renueva en recepción y vuelve a entrenar."
                : user.getNickname() + ", tu plan vence el " + DAY_MONTH.format(v.expiresAt()) + ". Renueva en recepción y sigue superándote.";
        notifications.notify(user, NotificationType.PAYMENT_REMINDER, "Recordatorio de pago", body, true);
        if (whatsappOutbox.isEnabled() && user.isWhatsappOptIn()) {
            String whatsappText = reminderTemplate.render(user, planDetail);
            whatsappOutbox.enqueue(user, NotificationType.PAYMENT_REMINDER.name(), whatsappText);
        }
        user.setLastReminderAt(clock.instant());
    }
}
