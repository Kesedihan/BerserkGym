package com.berserkgym.admin;

import com.berserkgym.admin.AdminUserService.*;
import com.berserkgym.admin.DashboardService.Dashboard;
import com.berserkgym.admin.DashboardService.Heatmap;
import com.berserkgym.common.ApiException;
import com.berserkgym.common.PageResponse;
import com.berserkgym.security.AuthUser;
import com.berserkgym.subscription.SubscriptionService.RenewalPreview;
import com.berserkgym.user.Role;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.YearMonth;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final DashboardService dashboard;
    private final AdminUserService users;

    public AdminController(DashboardService dashboard, AdminUserService users) {
        this.dashboard = dashboard;
        this.users = users;
    }

    // --- Dashboard (RF-14, RF-15) ---

    @GetMapping("/dashboard")
    public Dashboard dashboard(@RequestParam(required = false) YearMonth month,
                               @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return dashboard.dashboard(month, weekStart);
    }

    @GetMapping("/attendance")
    public Heatmap attendance(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart) {
        return dashboard.heatmap(weekStart);
    }

    // --- Usuarios y pagos (RF-17) ---

    @GetMapping("/users")
    public PageResponse<AdminUserRow> list(@AuthenticationPrincipal AuthUser me,
                                           @RequestParam(defaultValue = "ALL") StatusFilter status,
                                           @RequestParam(required = false) String q,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size,
                                           @RequestParam(defaultValue = "MEMBERS") DirectoryScope scope) {
        if (scope == DirectoryScope.PERSONAL && !me.isAdmin() && !me.isReception()) {
            throw ApiException.forbidden("No tienes permiso para ver el personal del gimnasio");
        }
        return users.list(status, q, page, size, scope);
    }

    @GetMapping("/users/counts")
    public StatusCounts counts() {
        return users.counts();
    }

    @GetMapping("/users/{id}")
    public AdminUserDetail detail(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        AdminUserDetail detail = users.detail(id);
        if (detail.user().role() == Role.RECEPTION && !detail.user().athleteAccess()
                && !me.isAdmin() && !me.isReception()) {
            throw ApiException.forbidden("No tienes permiso para ver este perfil de personal");
        }
        return detail;
    }

    @PatchMapping("/users/{id}")
    public AdminUserDetail update(@PathVariable Long id, @Valid @RequestBody AdminUserUpdate req) {
        return users.update(id, req);
    }

    public record UserRoleRequest(@jakarta.validation.constraints.NotNull Role role) {}

    @PatchMapping("/users/{id}/role")
    public AdminUserService.RoleUpdateResult updateRole(@PathVariable Long id, @Valid @RequestBody UserRoleRequest req) {
        return users.updateRole(id, req.role());
    }

    public record AthleteAccessRequest(boolean enabled) {}

    @PatchMapping("/users/{id}/athlete-access")
    public AdminUserService.RoleUpdateResult updateAthleteAccess(@PathVariable Long id,
                                                                  @Valid @RequestBody AthleteAccessRequest req) {
        return users.updateAthleteAccess(id, req.enabled());
    }

    @PostMapping("/users/{id}/renew")
    public RenewalResult renew(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                               @Valid @RequestBody(required = false) RenewRequest req) {
        return users.renew(me.id(), id, req);
    }

    @PostMapping("/users/{id}/renew/preview")
    public RenewalPreview previewRenewal(@PathVariable Long id,
                                         @Valid @RequestBody(required = false) RenewRequest req) {
        return users.previewRenewal(id, req);
    }

    @PostMapping("/users/{id}/custom-plan")
    public RenewalResult assignCustomPlan(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                                          @Valid @RequestBody CustomPlanRequest req) {
        return users.assignCustomPlan(me.id(), id, req);
    }

    @PostMapping("/users/{id}/custom-plan/preview")
    public RenewalPreview previewCustomPlan(@PathVariable Long id,
                                            @Valid @RequestBody CustomPlanRequest req) {
        return users.previewCustomPlan(id, req);
    }

    @PostMapping("/users/{id}/remind")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remind(@PathVariable Long id) {
        users.remind(id);
    }

    @PostMapping("/users/remind")
    public BulkReminderResult remindBulk(@RequestBody BulkReminderRequest req) {
        return users.remindBulk(req);
    }
}
