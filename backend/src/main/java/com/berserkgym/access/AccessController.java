package com.berserkgym.access;

import com.berserkgym.access.AccessService.*;
import com.berserkgym.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class AccessController {

    private final AccessService service;

    public AccessController(AccessService service) {
        this.service = service;
    }

    public record ValidateQrRequest(@NotBlank String token, String checkpoint) {}

    public record ManualAccessRequest(@NotNull Long userId, String checkpoint) {}

    /** HU-03: pase de ingreso del atleta. */
    @GetMapping("/api/me/qr")
    public QrPass myPass(@AuthenticationPrincipal AuthUser me) {
        return service.myPass(me.id());
    }

    /** HU-10 / RF-18: escáner de recepción. */
    @PostMapping("/api/admin/access/validate")
    public AccessResult validate(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ValidateQrRequest req) {
        return service.validateQr(me.id(), req.token(), req.checkpoint());
    }

    @PostMapping("/api/admin/access/manual")
    public AccessResult manual(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody ManualAccessRequest req) {
        return service.validateManual(me.id(), req.userId(), req.checkpoint());
    }

    @GetMapping("/api/admin/access/recent")
    public RecentAccesses recent(@RequestParam(defaultValue = "10") int limit) {
        return service.recent(limit);
    }
}
