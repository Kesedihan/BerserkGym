package com.berserkgym.admin;

import com.berserkgym.common.PageResponse;
import com.berserkgym.security.AuthUser;
import com.berserkgym.subscription.MembershipTerm;
import com.berserkgym.subscription.PaymentMethod;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/manual-members")
public class ManualMemberController {

    private final ManualMemberService members;

    public ManualMemberController(ManualMemberService members) {
        this.members = members;
    }

    public record SaleRequest(@NotNull MembershipTerm term, @Size(max = 80) String planName,
                              @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal price,
                              @Min(1) @Max(3650) Integer durationDays,
                              @NotNull PaymentMethod method, @NotNull SaleOrigin origin) {}

    public record CreateRequest(@NotBlank @Size(max = 120) String fullName,
                                @NotBlank @Size(max = 24)
                                @Pattern(regexp = "^(?:\\+?57[\\s()-]*)?(?:[0-9][\\s()-]*){10}$",
                                        message = "Ingresa un teléfono colombiano de 10 dígitos, con o sin +57")
                                String phone,
                                @NotNull MembershipTerm term, @Size(max = 80) String planName,
                                @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal price,
                                @Min(1) @Max(3650) Integer durationDays,
                                @NotNull PaymentMethod method, @NotNull SaleOrigin origin) {}

    @GetMapping
    public PageResponse<ManualMemberService.ManualMemberView> list(
            @RequestParam(required = false) String q,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return members.list(q, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ManualMemberService.SaleResult create(@AuthenticationPrincipal AuthUser actor,
                                                  @Valid @RequestBody CreateRequest request) {
        return members.create(input(request.fullName(), request.phone(), request), actor.id());
    }

    @PostMapping("/{id}/payments")
    public ManualMemberService.SaleResult renew(@AuthenticationPrincipal AuthUser actor, @PathVariable Long id,
                                                 @Valid @RequestBody SaleRequest request) {
        return members.renew(id, input(null, null, request), actor.id());
    }

    @GetMapping("/{id}/payments")
    public List<ManualMemberService.ManualPaymentView> payments(@PathVariable Long id) {
        return members.payments(id);
    }

    private static ManualMemberService.SaleInput input(String name, String phone, SaleRequest request) {
        return new ManualMemberService.SaleInput(name, phone, request.term(), request.planName(), request.price(),
                request.durationDays(), request.method(), request.origin());
    }

    private static ManualMemberService.SaleInput input(String name, String phone, CreateRequest request) {
        return new ManualMemberService.SaleInput(name, phone, request.term(), request.planName(), request.price(),
                request.durationDays(), request.method(), request.origin());
    }
}
