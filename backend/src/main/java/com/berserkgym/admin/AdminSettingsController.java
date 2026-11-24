package com.berserkgym.admin;

import com.berserkgym.common.ApiException;
import com.berserkgym.common.PageResponse;
import com.berserkgym.subscription.MembershipPricing;
import com.berserkgym.subscription.MembershipPricingRepository;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminSettingsController {

    private final MembershipPricingRepository pricing;
    private final UserRepository users;
    private final MotivationalMessageRepository messages;
    private final MotivationalMessageService motivationalMessages;

    public AdminSettingsController(MembershipPricingRepository pricing, UserRepository users,
                                   MotivationalMessageRepository messages, MotivationalMessageService motivationalMessages) {
        this.pricing = pricing;
        this.users = users;
        this.messages = messages;
        this.motivationalMessages = motivationalMessages;
    }

    public record PricingDto(BigDecimal dailyFee, BigDecimal weeklyFee, BigDecimal fortnightlyFee, BigDecimal monthlyFee,
                             String dailyPlanName, String weeklyPlanName, String fortnightlyPlanName, String monthlyPlanName) {
        static PricingDto of(MembershipPricing p) {
            return new PricingDto(p.getDailyFee(), p.getWeeklyFee(), p.getFortnightlyFee(), p.getMonthlyFee(),
                    p.getDailyPlanName(), p.getWeeklyPlanName(), p.getFortnightlyPlanName(), p.getMonthlyPlanName());
        }
    }

    public record PricingRequest(@NotNull @DecimalMin("0") BigDecimal dailyFee,
                                 @NotNull @DecimalMin("0") BigDecimal weeklyFee,
                                 @NotNull @DecimalMin("0") BigDecimal fortnightlyFee,
                                 @NotNull @DecimalMin("0") BigDecimal monthlyFee,
                                 @NotBlank @Size(max = 80) String dailyPlanName,
                                 @NotBlank @Size(max = 80) String weeklyPlanName,
                                 @NotBlank @Size(max = 80) String fortnightlyPlanName,
                                 @NotBlank @Size(max = 80) String monthlyPlanName) {}

    public record MessageRequest(@NotBlank @Size(max = 240) String text, Boolean active) {}

    public record MessageDto(Long id, String text, boolean active) {
        static MessageDto of(MotivationalMessage m) {
            return new MessageDto(m.getId(), m.getText(), m.isActive());
        }
    }

    @GetMapping("/pricing")
    @Transactional(readOnly = true)
    public PricingDto pricing() {
        return PricingDto.of(pricing.findById(1L).orElseThrow(() -> new IllegalStateException("No hay tarifas configuradas")));
    }

    @PutMapping("/pricing")
    @Transactional
    public PricingDto updatePricing(@Valid @RequestBody PricingRequest req) {
        MembershipPricing current = pricing.findById(1L)
                .orElseThrow(() -> new IllegalStateException("No hay tarifas configuradas"));
        current.setDailyFee(req.dailyFee());
        current.setWeeklyFee(req.weeklyFee());
        current.setFortnightlyFee(req.fortnightlyFee());
        current.setMonthlyFee(req.monthlyFee());
        current.setDailyPlanName(req.dailyPlanName().trim());
        current.setWeeklyPlanName(req.weeklyPlanName().trim());
        current.setFortnightlyPlanName(req.fortnightlyPlanName().trim());
        current.setMonthlyPlanName(req.monthlyPlanName().trim());
        users.updatePlanNamesForMembershipTerms(current.getDailyPlanName(), current.getWeeklyPlanName(),
                current.getFortnightlyPlanName(), current.getMonthlyPlanName());
        return PricingDto.of(current);
    }

    @GetMapping("/motivations")
    @Transactional(readOnly = true)
    public PageResponse<MessageDto> motivations(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) Boolean active,
            @RequestParam(required = false) String q) {
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        String query = q == null || q.isBlank() ? null : q.trim();
        return PageResponse.of(
                messages.findFiltered(active, query, PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.ASC, "id"))),
                MessageDto::of);
    }

    @PostMapping("/motivations")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public MessageDto createMotivation(@Valid @RequestBody MessageRequest req) {
        MotivationalMessage message = new MotivationalMessage();
        apply(message, req);
        return MessageDto.of(messages.save(message));
    }

    @PutMapping("/motivations/{id}")
    @Transactional
    public MessageDto updateMotivation(@PathVariable Long id, @Valid @RequestBody MessageRequest req) {
        MotivationalMessage message = findMessage(id);
        motivationalMessages.ensureActiveMessageRemains(message.isActive(), req.active() == null || req.active());
        apply(message, req);
        return MessageDto.of(message);
    }

    @DeleteMapping("/motivations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void deleteMotivation(@PathVariable Long id) {
        MotivationalMessage message = findMessage(id);
        motivationalMessages.ensureAnotherActiveMessageRemains(message.isActive());
        messages.delete(message);
    }

    private MotivationalMessage findMessage(Long id) {
        return messages.findById(id).orElseThrow(() -> ApiException.notFound("Mensaje motivacional"));
    }

    private void apply(MotivationalMessage message, MessageRequest req) {
        message.setText(req.text().trim());
        message.setActive(req.active() == null || req.active());
    }
}
