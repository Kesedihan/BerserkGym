package com.berserkgym.admin;

import com.berserkgym.auth.AuthService;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.PageResponse;
import com.berserkgym.subscription.MembershipPricing;
import com.berserkgym.subscription.MembershipPricingRepository;
import com.berserkgym.subscription.MembershipTerm;
import com.berserkgym.subscription.PaymentMethod;
import com.berserkgym.subscription.SubscriptionService;
import com.berserkgym.subscription.SubscriptionStatus;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ManualMemberService {

    private final ManualMemberRepository members;
    private final ManualPaymentRepository payments;
    private final MembershipPricingRepository pricing;
    private final UserRepository users;
    private final SubscriptionService subscriptions;
    private final Clock clock;

    public ManualMemberService(ManualMemberRepository members, ManualPaymentRepository payments,
                               MembershipPricingRepository pricing, UserRepository users,
                               SubscriptionService subscriptions, Clock clock) {
        this.members = members;
        this.payments = payments;
        this.pricing = pricing;
        this.users = users;
        this.subscriptions = subscriptions;
        this.clock = clock;
    }

    public record SaleInput(String fullName, String phone, MembershipTerm term, String planName,
                            BigDecimal price, Integer durationDays, PaymentMethod method, SaleOrigin origin) {}

    public record ManualMemberView(Long id, String fullName, String phone, String planName, BigDecimal fee,
                                   MembershipTerm term, LocalDate expiresAt, Long daysLeft,
                                   SubscriptionStatus status, Instant updatedAt) {}

    public record ManualPaymentView(Long id, String planName, BigDecimal amount, MembershipTerm term,
                                    PaymentMethod method, SaleOrigin origin, String reference,
                                    LocalDate previousExpiry, LocalDate periodStart, LocalDate periodEnd,
                                    String registeredBy, Instant paidAt) {}

    public record SaleResult(ManualMemberView member, ManualPaymentView payment) {}

    private record PlanDetails(String name, BigDecimal price, MembershipTerm term,
                               LocalDate periodStart, LocalDate periodEnd) {}

    @Transactional(readOnly = true)
    public PageResponse<ManualMemberView> list(String rawQuery, int page, int size) {
        String query = rawQuery == null ? "" : rawQuery.trim();
        int pageSize = Math.min(Math.max(size, 1), 100);
        PageRequest pageable = PageRequest.of(Math.max(page, 0), pageSize);
        var result = query.isEmpty()
                ? members.findAllByOrderByUpdatedAtDesc(pageable)
                : members.search(query, query.replaceAll("\\D", ""), pageable);
        return PageResponse.of(result, this::view);
    }

    @Transactional
    public SaleResult create(SaleInput input, Long registeredById) {
        String name = requiredText(input.fullName(), "El nombre del socio es obligatorio");
        String phone = normalizePhone(input.phone());
        User registeredBy = findStaff(registeredById);

        if (users.existsByPhone(phone) || users.existsByPhone(legacyPhone(phone))) {
            throw ApiException.conflict("PHONE_HAS_ACCOUNT", "Ese teléfono ya pertenece a una cuenta; registra el pago desde su perfil");
        }
        if (members.existsByFullNameIgnoreCaseAndPhone(name, phone)) {
            throw ApiException.conflict("MANUAL_MEMBER_EXISTS", "Ya existe ese socio sin cuenta; búscalo para registrar una renovación");
        }

        Instant now = clock.instant();
        ManualMember member = new ManualMember();
        member.setFullName(name);
        member.setPhone(phone);
        member.setCreatedAt(now);
        member.setUpdatedAt(now);
        return recordPayment(member, input, registeredBy, null);
    }

    @Transactional
    public SaleResult renew(Long memberId, SaleInput input, Long registeredById) {
        ManualMember member = members.findById(memberId)
                .orElseThrow(() -> ApiException.notFound("Socio sin cuenta"));
        return recordPayment(member, input, findStaff(registeredById), member.getPlanExpiresAt());
    }

    @Transactional(readOnly = true)
    public List<ManualPaymentView> payments(Long memberId) {
        if (!members.existsById(memberId)) throw ApiException.notFound("Socio sin cuenta");
        return payments.findByManualMemberIdOrderByPaidAtDesc(memberId).stream().map(this::paymentView).toList();
    }

    private SaleResult recordPayment(ManualMember member, SaleInput input, User registeredBy, LocalDate previousExpiry) {
        if (input.method() == null || input.origin() == null) {
            throw ApiException.badRequest("PAYMENT_DETAILS_REQUIRED", "El método de pago y su origen son obligatorios");
        }
        PlanDetails plan = planDetails(input, previousExpiry);
        Instant now = clock.instant();
        member.setPlanName(plan.name());
        member.setMonthlyFee(plan.price());
        member.setMembershipTerm(plan.term());
        member.setPlanExpiresAt(plan.periodEnd());
        member.setUpdatedAt(now);
        ManualMember savedMember = members.save(member);

        ManualPayment payment = new ManualPayment();
        payment.setManualMember(savedMember);
        payment.setPlanName(plan.name());
        payment.setAmount(plan.price());
        payment.setTerm(plan.term());
        payment.setMethod(input.method());
        payment.setOrigin(input.origin());
        payment.setPreviousExpiry(previousExpiry);
        payment.setPeriodStart(plan.periodStart());
        payment.setPeriodEnd(plan.periodEnd());
        payment.setRegisteredBy(registeredBy);
        payment.setPaidAt(now);
        ManualPayment savedPayment = payments.save(payment);
        savedPayment.setReference("MAN-" + now.toEpochMilli() + "-" + savedPayment.getId());
        return new SaleResult(view(savedMember), paymentView(savedPayment));
    }

    private PlanDetails planDetails(SaleInput input, LocalDate previousExpiry) {
        if (input.term() == null) {
            throw ApiException.badRequest("PLAN_REQUIRED", "Selecciona un plan");
        }
        LocalDate today = LocalDate.now(clock);
        LocalDate base = previousExpiry != null && !previousExpiry.isBefore(today)
                ? previousExpiry : today.minusDays(1);
        LocalDate periodStart = base.plusDays(1);
        if (input.term() == MembershipTerm.CUSTOM) {
            String name = requiredText(input.planName(), "El nombre del plan personalizado es obligatorio");
            if (input.price() == null || input.price().signum() < 0
                    || input.durationDays() == null || input.durationDays() < 1 || input.durationDays() > 3650) {
                throw ApiException.badRequest("INVALID_CUSTOM_PLAN", "Ingresa un precio válido y una duración de 1 a 3650 días");
            }
            return new PlanDetails(name, input.price(), MembershipTerm.CUSTOM, periodStart,
                    base.plusDays(input.durationDays()));
        }

        MembershipPricing rates = pricing.findById(1L)
                .orElseThrow(() -> new IllegalStateException("No hay tarifas de membresía configuradas"));
        return new PlanDetails(rates.planNameFor(input.term()), rates.feeFor(input.term()), input.term(),
                periodStart, input.term().addTo(base));
    }

    private ManualMemberView view(ManualMember member) {
        LocalDate today = LocalDate.now(clock);
        long daysLeft = ChronoUnit.DAYS.between(today, member.getPlanExpiresAt());
        SubscriptionStatus status = member.getPlanExpiresAt().isBefore(today)
                ? SubscriptionStatus.EXPIRED
                : daysLeft <= subscriptions.threshold() ? SubscriptionStatus.EXPIRING : SubscriptionStatus.ACTIVE;
        return new ManualMemberView(member.getId(), member.getFullName(), member.getPhone(), member.getPlanName(),
                member.getMonthlyFee(), member.getMembershipTerm(), member.getPlanExpiresAt(), daysLeft, status,
                member.getUpdatedAt());
    }

    private ManualPaymentView paymentView(ManualPayment payment) {
        return new ManualPaymentView(payment.getId(), payment.getPlanName(), payment.getAmount(), payment.getTerm(),
                payment.getMethod(), payment.getOrigin(), payment.getReference(), payment.getPreviousExpiry(),
                payment.getPeriodStart(), payment.getPeriodEnd(),
                payment.getRegisteredBy() == null ? null : payment.getRegisteredBy().getFullName(), payment.getPaidAt());
    }

    private User findStaff(Long userId) {
        User staff = users.findById(userId).orElseThrow(() -> ApiException.notFound("Usuario del personal"));
        if (staff.getRole() != Role.ADMIN && staff.getRole() != Role.RECEPTION) {
            throw ApiException.forbidden("Solo Administración o Recepción puede registrar ventas manuales");
        }
        return staff;
    }

    private static String normalizePhone(String phone) {
        if (phone == null || !phone.trim().matches("^(?:\\+?57[\\s()-]*)?(?:[0-9][\\s()-]*){10}$")) {
            throw ApiException.badRequest("INVALID_PHONE", "Ingresa un teléfono colombiano válido de 10 dígitos");
        }
        return AuthService.normalizePhone(phone.trim());
    }

    private static String legacyPhone(String normalizedPhone) {
        return normalizedPhone.startsWith("+57") ? normalizedPhone.substring(3) : normalizedPhone;
    }

    private static String requiredText(String value, String message) {
        if (value == null || value.isBlank()) throw ApiException.badRequest("REQUIRED_FIELD", message);
        return value.trim();
    }
}
