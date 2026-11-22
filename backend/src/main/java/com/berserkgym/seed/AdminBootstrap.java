package com.berserkgym.seed;

import com.berserkgym.auth.AuthService;
import com.berserkgym.common.AppProperties;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import java.time.Clock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crea el primer administrador (ADMIN_PHONE / ADMIN_PASSWORD) si la base de datos no tiene ninguno. */
@Component
@Order(1)
public class AdminBootstrap implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final AppProperties props;
    private final Clock clock;

    public AdminBootstrap(UserRepository users, PasswordEncoder encoder, AppProperties props, Clock clock) {
        this.users = users;
        this.encoder = encoder;
        this.props = props;
        this.clock = clock;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (users.existsByRole(Role.ADMIN)) {
            return;
        }
        AppProperties.Admin cfg = props.admin();
        User admin = new User();
        admin.setFullName(cfg.fullName());
        admin.setNickname(cfg.nickname());
        admin.setPhone(AuthService.normalizePhone(cfg.phone()));
        admin.setPasswordHash(encoder.encode(cfg.password()));
        admin.setRole(Role.ADMIN);
        admin.setCreatedAt(clock.instant());
        users.save(admin);
        admin.setMemberCode("ADM-%02d".formatted(admin.getId()));
        users.save(admin);
        log.warn("Administrador inicial creado ({}). Cambia ADMIN_PASSWORD en producción.", admin.getPhone());
    }
}
