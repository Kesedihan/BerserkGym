package com.berserkgym.notification;

import com.berserkgym.notification.NotificationService.NotificationList;
import com.berserkgym.common.AppProperties;
import com.berserkgym.security.AuthUser;
import com.berserkgym.user.UserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class NotificationController {

    private final NotificationService service;
    private final UserRepository users;
    private final AppProperties properties;

    public NotificationController(NotificationService service, UserRepository users, AppProperties properties) {
        this.service = service;
        this.users = users;
        this.properties = properties;
    }

    public record DeviceRequest(String token, @NotBlank @Pattern(regexp = "ANDROID|IOS|WEB") String platform,
                                String endpoint, String p256dh, String auth) {}
    public record VapidPublicKey(String publicKey) {}

    @GetMapping("/notifications")
    public NotificationList list(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "30") int limit) {
        return service.list(me.id(), limit);
    }

    @GetMapping("/notifications/vapid-public-key")
    public VapidPublicKey vapidPublicKey() {
        var push = properties.push();
        boolean configured = push != null && push.vapidPublicKey() != null && !push.vapidPublicKey().isBlank()
                && push.vapidPrivateKey() != null && !push.vapidPrivateKey().isBlank();
        return new VapidPublicKey(configured ? push.vapidPublicKey() : null);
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
        if ("WEB".equals(req.platform())) {
            service.registerWebPush(users.getReferenceById(me.id()), req.endpoint(), req.p256dh(), req.auth());
        } else {
            service.registerDevice(users.getReferenceById(me.id()), req.token(), req.platform());
        }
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
