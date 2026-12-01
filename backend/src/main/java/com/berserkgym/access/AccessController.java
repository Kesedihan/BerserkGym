package com.berserkgym.access;

import com.berserkgym.access.AccessService.*;
import com.berserkgym.access.AccessConfigurationService.AccessConfig;
import com.berserkgym.access.AccessConfigurationService.StaticVenueQr;
import com.berserkgym.security.AuthUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
public class AccessController {

    private final AccessService service;
    private final AccessConfigurationService configuration;

    public AccessController(AccessService service, AccessConfigurationService configuration) {
        this.service = service;
        this.configuration = configuration;
    }

    public record ValidateQrRequest(@NotBlank String token, String checkpoint) {}

    public record ManualAccessRequest(@NotNull Long userId, String checkpoint) {}
    public record VenueCheckInRequest(@NotBlank String token, String checkpoint) {}
    public record AccessConfigRequest(@NotNull AccessMode accessMode) {}
    public record StoriesEnabledRequest(@NotNull Boolean enabled) {}

    @GetMapping("/api/me/access-mode")
    public AccessMode mode() {
        return configuration.mode();
    }

    @GetMapping("/api/admin/access/config")
    public AccessConfig config() {
        return configuration.config();
    }

    @PutMapping("/api/admin/access/config")
    public AccessConfig updateConfig(@Valid @RequestBody AccessConfigRequest request) {
        return configuration.updateMode(request.accessMode());
    }

    @GetMapping("/api/me/stories-enabled")
    public boolean storiesEnabled() {
        return configuration.storiesEnabled();
    }

    @PutMapping("/api/admin/stories-enabled")
    public boolean updateStoriesEnabled(@Valid @RequestBody StoriesEnabledRequest request) {
        return configuration.updateStoriesEnabled(request.enabled());
    }

    @GetMapping("/api/admin/access/static-qr")
    public StaticVenueQr staticQr() {
        return configuration.staticQr();
    }

    @PostMapping("/api/admin/access/static-qr/regenerate")
    public StaticVenueQr regenerateStaticQr() {
        return configuration.regenerateStaticQr();
    }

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

    @PostMapping("/api/access/check-in/venue")
    public AccessResult checkInVenue(@AuthenticationPrincipal AuthUser me,
                                     @Valid @RequestBody VenueCheckInRequest request) {
        return service.checkInVenue(me.id(), request.token(), request.checkpoint());
    }
}
