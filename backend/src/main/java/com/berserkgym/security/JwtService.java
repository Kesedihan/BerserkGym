package com.berserkgym.security;

import com.berserkgym.common.AppProperties;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import java.time.Clock;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.context.annotation.DependsOn;
import org.springframework.stereotype.Service;

/**
 * Emite y valida los JWT firmados (HS256):
 * <ul>
 *   <li>{@code typ=access}: token de sesión de corta duración.</li>
 *   <li>{@code typ=qr}: pase de ingreso rotativo (RF-05). Caduca en minutos para que una captura de pantalla no sirva.</li>
 * </ul>
 */
@Service
@DependsOn("productionJwtSecretValidator")
public class JwtService {

    private static final String TYPE = "typ";
    private static final String ROLE = "role";
    private static final String ATHLETE_ACCESS = "athleteAccess";

    private final SecretKey key;
    private final AppProperties.Jwt cfg;
    private final Clock clock;

    public JwtService(AppProperties props, Clock clock) {
        this.cfg = props.jwt();
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(cfg.secret()));
        this.clock = clock;
    }

    public String accessToken(User user) {
        Instant now = clock.instant();
        return Jwts.builder()
                .subject(user.getId().toString())
                .claim(TYPE, "access")
                .claim(ROLE, user.getRole().name())
                .claim(ATHLETE_ACCESS, user.hasAthleteAccess())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(cfg.accessTtl())))
                .signWith(key)
                .compact();
    }

    public long accessTtlSeconds() {
        return cfg.accessTtl().toSeconds();
    }

    public Optional<AuthUser> parseAccess(String token) {
        return parse(token, "access").map(c -> new AuthUser(Long.valueOf(c.getSubject()),
                Role.valueOf(c.get(ROLE, String.class)), Boolean.TRUE.equals(c.get(ATHLETE_ACCESS, Boolean.class))));
    }

    public record QrToken(String token, Instant expiresAt) {}

    public QrToken qrToken(Long userId) {
        Instant now = clock.instant();
        Instant exp = now.plus(cfg.qrTtl());
        String token = Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(userId.toString())
                .claim(TYPE, "qr")
                .issuedAt(Date.from(now))
                .expiration(Date.from(exp))
                .signWith(key)
                .compact();
        return new QrToken(token, exp);
    }

    public Optional<Long> parseQr(String token) {
        return parse(token, "qr").map(c -> Long.valueOf(c.getSubject()));
    }

    public String venueQrToken(long venueId, int version, Instant issuedAt) {
        return Jwts.builder()
                .subject(Long.toString(venueId))
                .claim(TYPE, "venue_qr")
                .claim("venueId", venueId)
                .claim("version", version)
                .issuedAt(Date.from(issuedAt))
                .signWith(key)
                .compact();
    }

    public Optional<VenueQrClaims> parseVenueQr(String token) {
        return parse(token, "venue_qr").map(c -> new VenueQrClaims(
                c.get("venueId", Number.class).longValue(),
                c.get("version", Number.class).intValue()));
    }

    public record VenueQrClaims(long venueId, int version) {}

    private Optional<Claims> parse(String token, String expectedType) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        try {
            Claims claims = Jwts.parser().verifyWith(key).clock(() -> Date.from(clock.instant())).build()
                    .parseSignedClaims(token.trim()).getPayload();
            return expectedType.equals(claims.get(TYPE, String.class)) ? Optional.of(claims) : Optional.empty();
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }
}
