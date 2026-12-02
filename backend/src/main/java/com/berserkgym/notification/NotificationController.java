package com.berserkgym.notification;

import com.berserkgym.notification.NotificationService.NotificationList;
import com.berserkgym.notification.NotificationService.NotificationPreferenceUpdate;
import com.berserkgym.notification.NotificationService.NotificationPreferenceView;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService service;
    private final UserRepository users;

    public NotificationController(NotificationService service, UserRepository users) {
        this.service = service;
        this.users = users;
    }

    public record DeviceRequest(String token, @NotBlank @Pattern(regexp = "ANDROID|IOS") String platform,
                                String endpoint, String p256dh, String auth) {}
    public record PreferenceUpdate(@NotNull NotificationType type, @NotNull Boolean enabled) {}
    public record PreferenceRequest(@NotEmpty List<@Valid PreferenceUpdate> preferences) {}
    @GetMapping("/notifications")
    public NotificationList list(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "30") int limit) {
        return service.list(me.id(), limit);
    }

    @GetMapping("/notifications/preferences")
    public List<NotificationPreferenceView> preferences(@AuthenticationPrincipal AuthUser me) {
        return service.preferences(me.id());
    }

    @PutMapping("/notifications/preferences")
    public List<NotificationPreferenceView> updatePreferences(@AuthenticationPrincipal AuthUser me,
                                                               @Valid @RequestBody PreferenceRequest req) {
        List<NotificationPreferenceUpdate> updates = req.preferences().stream()
                .map(item -> new NotificationPreferenceUpdate(item.type(), item.enabled()))
                .toList();
        return service.updatePreferences(me.id(), users.getReferenceById(me.id()), updates);
    }

    @PostMapping("/notifications/{id}/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.markRead(me.id(), id);
    }

    @PostMapping("/notifications/read-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void readAll(@AuthenticationPrincipal AuthUser me) {
        service.markAllRead(me.id());
    }

    @DeleteMapping("/notifications")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void clear(@AuthenticationPrincipal AuthUser me) {
        service.clear(me.id());
    }

    /** La app Capacitor registra aquí su token de push tras pedir permiso al usuario. */
    @PostMapping("/devices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registerDevice(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody DeviceRequest req) {
        service.registerDevice(users.getReferenceById(me.id()), req.token(), req.platform());
    }

    @DeleteMapping("/devices/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregisterDevice(@AuthenticationPrincipal AuthUser me, @PathVariable String token) {
        service.unregisterDevice(me.id(), token);
    }

    @DeleteMapping("/devices/web")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregisterWebPush(@AuthenticationPrincipal AuthUser me, @RequestParam @NotBlank String endpoint) {
        service.unregisterWebPush(me.id(), endpoint);
    }
}
