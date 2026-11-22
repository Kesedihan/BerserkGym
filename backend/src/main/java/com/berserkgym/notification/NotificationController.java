package com.berserkgym.notification;

import com.berserkgym.notification.NotificationService.NotificationList;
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

    public NotificationController(NotificationService service, UserRepository users) {
        this.service = service;
        this.users = users;
    }

    public record DeviceRequest(@NotBlank String token, @NotBlank @Pattern(regexp = "ANDROID|IOS|WEB") String platform) {}

    @GetMapping("/notifications")
    public NotificationList list(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "30") int limit) {
        return service.list(me.id(), limit);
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

    /** La app Capacitor registra aquí su token de push tras pedir permiso al usuario. */
    @PostMapping("/devices")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void registerDevice(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody DeviceRequest req) {
        service.registerDevice(users.getReferenceById(me.id()), req.token(), req.platform());
    }

    @DeleteMapping("/devices/{token}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unregisterDevice(@PathVariable String token) {
        service.unregisterDevice(token);
    }
}
