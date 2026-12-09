package com.berserkgym.security;

import com.berserkgym.common.AppProperties;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.util.matcher.RegexRequestMatcher;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class SecurityConfig {

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http, JwtService jwtService) throws Exception {
        http.csrf(c -> c.disable())
                .cors(c -> {})
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(f -> f.disable())
                .httpBasic(b -> b.disable())
                .authorizeHttpRequests(a -> a
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/ping").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exercises/*/video").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/exercises", "/api/routines/templates").permitAll()
                        .requestMatchers(new RegexRequestMatcher("^/api/exercises/[0-9]+$", HttpMethod.GET.name()))
                        .permitAll()
                        .requestMatchers("/api/auth/**", "/actuator/health", "/actuator/info",
                                "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/error").permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/", "/index.html", "/assets/**", "/icons/**", "/images/**", "/exercises/**",
                                "/logo.svg", "/logoBerserk.jpeg",
                                "/favicon.ico", "/apple-touch-icon.png", "/manifest.webmanifest", "/sw.js", "/workbox-*.js",
                                "/welcome", "/login", "/register", "/forgot-password", "/reset-password",
                                "/pass", "/train/**", "/ranks", "/community/**", "/profile", "/users/*",
                                "/admin", "/admin/**")
                        .permitAll()
                        .requestMatchers(HttpMethod.GET,
                                "/api/admin/dashboard", "/api/admin/attendance",
                                "/api/admin/users", "/api/admin/users/counts", "/api/admin/users/*")
                        .hasAnyRole("ADMIN", "TRAINER", "RECEPTION")
                        .requestMatchers(HttpMethod.GET, "/api/admin/routines", "/api/admin/plans")
                        .hasAnyRole("ADMIN", "TRAINER")
                        .requestMatchers(HttpMethod.POST, "/api/admin/users")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/admin/routines", "/api/admin/plans")
                        .hasAnyRole("ADMIN", "TRAINER")
                        .requestMatchers(HttpMethod.POST, "/api/admin/routines/*/assign")
                        .hasAnyRole("ADMIN", "TRAINER")
                        .requestMatchers(HttpMethod.PUT, "/api/admin/routines/*")
                        .hasAnyRole("ADMIN", "TRAINER")
                        .requestMatchers(HttpMethod.PATCH, "/api/admin/users/*/role", "/api/admin/users/*/athlete-access")
                        .hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/admin/users/*/renew", "/api/admin/users/*/remind",
                                "/api/admin/users/remind")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers(HttpMethod.GET, "/api/admin/manual-members", "/api/admin/manual-members/**")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers(HttpMethod.POST, "/api/admin/manual-members", "/api/admin/manual-members/*/payments")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers(HttpMethod.GET, "/api/admin/whatsapp/reminder-template")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers(HttpMethod.PUT, "/api/admin/whatsapp/reminder-template")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers("/api/admin/access/**")
                        .hasAnyRole("ADMIN", "TRAINER", "RECEPTION")
                        .requestMatchers("/api/admin/medals", "/api/admin/medals/**")
                        .hasAnyRole("ADMIN", "TRAINER", "RECEPTION")
                        .requestMatchers("/api/admin/equipment/**", "/api/admin/equipment", "/api/admin/maintenance/**")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers("/api/admin/notes/**", "/api/admin/notes")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers("/api/admin/pricing", "/api/admin/motivations", "/api/admin/motivations/**")
                        .hasAnyRole("ADMIN", "RECEPTION")
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .anyRequest().access((authentication, context) -> {
                            var current = authentication.get();
                            if (!current.isAuthenticated() || current instanceof AnonymousAuthenticationToken) {
                                return new AuthorizationDecision(false);
                            }
                            Object principal = current.getPrincipal();
                            if (principal instanceof AuthUser user && user.isReception() && !user.hasAthleteAccess()) {
                                return new AuthorizationDecision(receptionSelfServiceAllowed(context.getRequest()));
                            }
                            return new AuthorizationDecision(true);
                        }))
                .exceptionHandling(e -> e
                        .authenticationEntryPoint((req, res, ex) ->
                                writeError(res, 401, "UNAUTHORIZED", "Sesión no válida o expirada"))
                        .accessDeniedHandler((req, res, ex) ->
                                writeError(res, 403, "FORBIDDEN", "No tienes permiso para esta acción")))
                .addFilterBefore(new JwtAuthFilter(jwtService), UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(AppProperties props) {
        CorsConfiguration cfg = new CorsConfiguration();
        cfg.setAllowedOriginPatterns(props.corsAllowedOrigins());
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("*"));
        cfg.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cfg);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    /** Evita que Spring Boot cree un usuario en memoria con contraseña generada: la autenticación es solo por JWT. */
    @Bean
    public UserDetailsService userDetailsService() {
        return username -> {
            throw new UsernameNotFoundException(username);
        };
    }

    private static void writeError(HttpServletResponse res, int status, String code, String message) throws IOException {
        res.setStatus(status);
        res.setContentType("application/json;charset=UTF-8");
        res.getWriter().write("{\"status\":%d,\"code\":\"%s\",\"message\":\"%s\",\"timestamp\":\"%s\"}"
                .formatted(status, code, message, Instant.now()));
    }

    private static boolean receptionSelfServiceAllowed(jakarta.servlet.http.HttpServletRequest request) {
        String path = request.getServletPath();
        return (path.equals("/api/me") && (request.getMethod().equals("GET") || request.getMethod().equals("PUT")))
                || (path.equals("/api/me/password") && request.getMethod().equals("POST"))
                || (path.equals("/api/notifications") && request.getMethod().equals("GET"))
                || (path.equals("/api/notifications/read-all") && request.getMethod().equals("POST"))
                || (path.matches("/api/notifications/\\d+/read") && request.getMethod().equals("POST"));
    }
}
