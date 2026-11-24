package com.berserkgym.admin;

import com.berserkgym.auth.AuthService;
import com.berserkgym.common.ApiException;
import com.berserkgym.user.Role;
import com.berserkgym.user.User;
import com.berserkgym.user.UserRepository;
import com.berserkgym.user.UserSummary;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Clock;
import java.time.Instant;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/staff")
public class AdminReceptionController {

    private static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";

    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    public AdminReceptionController(UserRepository users, PasswordEncoder passwordEncoder, Clock clock) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.clock = clock;
    }

    public record ReceptionRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(min = 3, max = 40)
            @Pattern(regexp = "^[\\p{L}\\p{N} ._-]+$", message = "Solo letras, números, espacios, punto, guion y guion bajo")
            String nickname,
            @NotBlank @Size(max = 24)
            @Pattern(regexp = "^(?:\\+?57[\\s()-]*)?(?:[0-9][\\s()-]*){10}$",
                    message = "Ingresa un teléfono colombiano de 10 dígitos, con o sin +57")
            String phone,
            @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = "Mínimo 8 caracteres, una letra y un número")
            String password) {}

    @PostMapping("/reception")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public UserSummary createReception(@Valid @RequestBody ReceptionRequest request) {
        String nickname = request.nickname().trim();
        String phone = AuthService.normalizePhone(request.phone());
        String email = request.email() == null || request.email().isBlank()
                ? null : request.email().trim().toLowerCase();

        if (users.existsByNicknameIgnoreCase(nickname)) {
            throw ApiException.conflict("NICKNAME_TAKEN", "Ese apodo ya está en uso");
        }
        if (users.existsByPhone(phone) || users.existsByPhone(phone.substring(3))) {
            throw ApiException.conflict("PHONE_TAKEN", "Ya existe una cuenta con ese teléfono");
        }
        if (email != null && users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("EMAIL_TAKEN", "Ya existe una cuenta con ese correo");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setNickname(nickname);
        user.setPhone(phone);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setRole(Role.RECEPTION);
        user.setAthleteAccess(false);
        user.setCreatedAt(clock.instant());
        users.save(user);
        user.setMemberCode(AuthService.memberCode(user.getId()));
        return UserSummary.of(user);
    }
}
