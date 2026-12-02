package com.berserkgym.subscription;

import com.berserkgym.admin.MotivationalMessageService;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.AppProperties;
import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.notification.PushDeliveryResult;
import com.berserkgym.user.User;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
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
    private final MembershipPricingRepository pricing;
    private final MotivationalMessageService motivationalMessages;
    private final Clock clock;

    public SubscriptionService(AppProperties props, PaymentRepository payments, NotificationService notifications,
                               MembershipPricingRepository pricing, MotivationalMessageService motivationalMessages,
                               Clock clock) {
        this.props = props;
        this.payments = payments;
        this.notifications = notifications;
        this.pricing = pricing;
        this.motivationalMessages = motivationalMessages;
        this.clock = clock;
    }

    public record SubscriptionView(SubscriptionStatus status, String planName, BigDecimal fee,
                                   MembershipTerm term, LocalDate expiresAt, Long daysLeft, String message) {}

    public record RenewalPreview(String planName, BigDecimal fee, MembershipTerm term, int durationDays,
                                 LocalDate previousExpiry, LocalDate periodStart, LocalDate newExpiry) {}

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
        MembershipPricing rates = pricing.findById(1L).orElseThrow(() -> new IllegalStateException("No hay tarifas configuradas"));
        RenewalPreview preview = previewRenewal(user, term, rates);
        Payment p = new Payment();
        p.setUser(user);
        p.setAmount(preview.fee());
        p.setTerm(preview.term());
        p.setMethod(method != null ? method : PaymentMethod.CASH);
        p.setPreviousExpiry(preview.previousExpiry());
        p.setPeriodStart(preview.periodStart());
        p.setPeriodEnd(preview.newExpiry());
        p.setRegisteredBy(admin);
        p.setPaidAt(clock.instant());
        payments.save(p);
        LocalDate today = LocalDate.now(clock);
        p.setReference("REN-%d-%02d%02d-%d".formatted(today.getYear(), today.getMonthValue(), today.getDayOfMonth(), p.getId()));

        user.setPlanExpiresAt(preview.newExpiry());
        user.setPlanName(preview.planName());
        user.setMembershipTerm(preview.term());
        user.setMonthlyFee(preview.fee());

        String title = "Plan renovado";
        String body = "Tu suscripción está al día hasta el " + DAY_MONTH.format(preview.newExpiry()) + ". ¡A por más!";
        notifications.notify(user, NotificationType.PLAN_RENEWED, title, body, true);
        return p;
    }

    @Transactional(readOnly = true)
    public RenewalPreview previewRenewal(User user, MembershipTerm term) {
        MembershipPricing rates = pricing.findById(1L).orElseThrow(() -> new IllegalStateException("No hay tarifas configuradas"));
        return previewRenewal(user, term, rates);
    }

    private RenewalPreview previewRenewal(User user, MembershipTerm term, MembershipPricing rates) {
        if (term == null || term == MembershipTerm.CUSTOM) {
            throw ApiException.badRequest("CUSTOM_TERM_REQUIRES_PLAN", "Usa la asignación de plan personalizado");
        }
        LocalDate today = LocalDate.now(clock);
        LocalDate previous = user.getPlanExpiresAt();
        LocalDate base = renewalBase(previous, today);
        LocalDate newExpiry = term.addTo(base);
        return new RenewalPreview(rates.planNameFor(term), rates.feeFor(term), term,
                Math.toIntExact(ChronoUnit.DAYS.between(base, newExpiry)), previous, base.plusDays(1), newExpiry);
    }

    @Transactional
    public Payment renewCustom(User user, String planName, BigDecimal amount, int durationDays,
                               PaymentMethod method, User admin) {
        RenewalPreview preview = previewCustom(user, planName, amount, durationDays);
        Payment payment = new Payment();
        payment.setUser(user);
        payment.setAmount(preview.fee());
        payment.setTerm(preview.term());
        payment.setMethod(method != null ? method : PaymentMethod.CASH);
        payment.setPreviousExpiry(preview.previousExpiry());
        payment.setPeriodStart(preview.periodStart());
        payment.setPeriodEnd(preview.newExpiry());
        payment.setRegisteredBy(admin);
        payment.setPaidAt(clock.instant());
        payments.save(payment);
        LocalDate today = LocalDate.now(clock);
        payment.setReference("REN-%d-%02d%02d-%d".formatted(
                today.getYear(), today.getMonthValue(), today.getDayOfMonth(), payment.getId()));

        user.setPlanExpiresAt(preview.newExpiry());
        user.setPlanName(preview.planName());
        user.setMembershipTerm(preview.term());
        user.setMonthlyFee(preview.fee());
        String title = "Plan personalizado asignado";
        String body = "Tu plan está activo hasta el " + DAY_MONTH.format(preview.newExpiry()) + ". ¡A por más!";
        notifications.notify(user, NotificationType.PLAN_RENEWED, title, body, true);
        return payment;
    }

    @Transactional(readOnly = true)
    public RenewalPreview previewCustom(User user, String planName, BigDecimal amount, int durationDays) {
        if (planName == null || planName.isBlank() || amount == null || amount.signum() < 0
                || durationDays < 1) {
            throw ApiException.badRequest("INVALID_CUSTOM_PLAN", "El nombre, la tarifa y el plazo del plan son obligatorios");
        }
        LocalDate today = LocalDate.now(clock);
        LocalDate previous = user.getPlanExpiresAt();
        LocalDate base = renewalBase(previous, today);
        LocalDate newExpiry = base.plusDays(durationDays);
        return new RenewalPreview(planName.trim(), amount, MembershipTerm.CUSTOM, durationDays,
                previous, base.plusDays(1), newExpiry);
    }

    private static LocalDate renewalBase(LocalDate previousExpiry, LocalDate today) {
        return previousExpiry != null && !previousExpiry.isBefore(today) ? previousExpiry : today.minusDays(1);
    }

    /** RF-17: recordatorio push de pago. */
    @Transactional
    public boolean sendReminder(User user) {
        if (reminderDisabledReason(user) != null) return false;
        SubscriptionView v = view(user);
        String body = v.expiresAt() == null
                ? user.getNickname() + ", activa tu plan en recepción y empieza a sumar."
                : v.status() == SubscriptionStatus.EXPIRED
                ? user.getNickname() + ", tu plan venció el " + DAY_MONTH.format(v.expiresAt()) + ". Renueva en recepción y vuelve a entrenar."
                : user.getNickname() + ", tu plan vence el " + DAY_MONTH.format(v.expiresAt()) + ". Renueva en recepción y sigue superándote.";
        return deliverReminder(user, "Recordatorio de pago", body);
    }

    public boolean sendReminder(User user, String title, String body) {
        if (reminderDisabledReason(user) != null) return false;
        return deliverReminder(user, title, body);
    }

    public String reminderDisabledReason(User user) {
        ZoneId zone = ZoneId.of(props.timezone());
        LocalDate today = LocalDate.now(clock.withZone(zone));
        if (user.getPlanExpiresAt() == null) {
            return "El socio no tiene fecha de vencimiento.";
        }
        if (ChronoUnit.DAYS.between(today, user.getPlanExpiresAt()) != 5) {
            return "El recordatorio solo se puede enviar cinco días antes del vencimiento.";
        }
        if (user.getLastReminderAt() != null
                && LocalDate.ofInstant(user.getLastReminderAt(), zone).equals(today)) {
            return "El recordatorio ya se envió hoy.";
        }
        return null;
    }

    private boolean deliverReminder(User user, String title, String body) {
        PushDeliveryResult result = notifications.notifyIfPushDelivered(
                user, NotificationType.PAYMENT_REMINDER, title, body);
        if (!result.delivered()) {
            return false;
        }
        user.setLastReminderAt(clock.instant());
        return true;
    }
}
