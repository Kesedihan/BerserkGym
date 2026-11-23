package com.berserkgym.admin;

import com.berserkgym.admin.AdminUserService.*;
import com.berserkgym.admin.DashboardService.Dashboard;
import com.berserkgym.admin.DashboardService.Heatmap;
import com.berserkgym.common.PageResponse;
import com.berserkgym.security.AuthUser;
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
    public PageResponse<AdminUserRow> list(@RequestParam(defaultValue = "ALL") StatusFilter status,
                                           @RequestParam(required = false) String q,
                                           @RequestParam(defaultValue = "0") int page,
                                           @RequestParam(defaultValue = "20") int size) {
        return users.list(status, q, page, size);
    }

    @GetMapping("/users/counts")
    public StatusCounts counts() {
        return users.counts();
    }

    @GetMapping("/users/{id}")
    public AdminUserDetail detail(@PathVariable Long id) {
        return users.detail(id);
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

    @PostMapping("/users/{id}/renew")
    public RenewalResult renew(@AuthenticationPrincipal AuthUser me, @PathVariable Long id,
                               @Valid @RequestBody(required = false) RenewRequest req) {
        return users.renew(me.id(), id, req);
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
