package com.berserkgym.access;

import com.berserkgym.common.ApiException;
import com.berserkgym.security.JwtService;
import java.time.Clock;
import java.time.Instant;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccessConfigurationService {

    private final GymAccessSettingsRepository settings;
    private final JwtService jwt;
    private final Clock clock;

    public AccessConfigurationService(GymAccessSettingsRepository settings, JwtService jwt, Clock clock) {
        this.settings = settings;
        this.jwt = jwt;
        this.clock = clock;
    }

    public record AccessConfig(AccessMode accessMode, int staticQrVersion, Instant staticQrUpdatedAt,
                               boolean storiesEnabled) {}

    public record StaticVenueQr(long venueId, int version, Instant updatedAt, String token) {}

    @Transactional(readOnly = true)
    public AccessConfig config() {
        return toConfig(getSettings());
    }

    @Transactional(readOnly = true)
    public AccessMode mode() {
        return getSettings().getAccessMode();
    }

    @Transactional(readOnly = true)
    public boolean storiesEnabled() {
        return getSettings().isStoriesEnabled();
    }

    @Transactional
    public boolean updateStoriesEnabled(boolean enabled) {
        GymAccessSettings current = lockSettings();
        current.setStoriesEnabled(enabled);
        return current.isStoriesEnabled();
    }

    @Transactional
    public AccessConfig updateMode(AccessMode mode) {
        GymAccessSettings current = lockSettings();
        current.setAccessMode(mode);
        return toConfig(current);
    }

    @Transactional(readOnly = true)
    public StaticVenueQr staticQr() {
        GymAccessSettings current = getSettings();
        return qr(current);
    }

    @Transactional
    public StaticVenueQr regenerateStaticQr() {
        GymAccessSettings current = lockSettings();
        current.setStaticQrVersion(Math.incrementExact(current.getStaticQrVersion()));
        current.setStaticQrUpdatedAt(clock.instant());
        return qr(current);
    }

    private GymAccessSettings getSettings() {
        return settings.findById(GymAccessSettings.DEFAULT_VENUE_ID)
                .orElseThrow(() -> new IllegalStateException("No hay configuración de acceso para la sede"));
    }

    private GymAccessSettings lockSettings() {
        return settings.findLockedById(GymAccessSettings.DEFAULT_VENUE_ID)
                .orElseThrow(() -> new IllegalStateException("No hay configuración de acceso para la sede"));
    }

    private StaticVenueQr qr(GymAccessSettings current) {
        long venueId = current.getId();
        Instant updatedAt = current.getStaticQrUpdatedAt();
        return new StaticVenueQr(venueId, current.getStaticQrVersion(), updatedAt,
                jwt.venueQrToken(venueId, current.getStaticQrVersion(), updatedAt));
    }

    private static AccessConfig toConfig(GymAccessSettings settings) {
        return new AccessConfig(settings.getAccessMode(), settings.getStaticQrVersion(),
                settings.getStaticQrUpdatedAt(), settings.isStoriesEnabled());
    }
}
