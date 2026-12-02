package com.berserkgym.auth;

import com.berserkgym.user.UserSummary;
import com.berserkgym.user.StrengthReferenceSex;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

public final class AuthDtos {

    private AuthDtos() {}

    public static final String PASSWORD_REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String PASSWORD_MSG = "Mínimo 8 caracteres, una letra y un número";

    /** RF-01: registro por pasos (el cliente envía todo al final del paso 3). */
    public record RegisterRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Size(min = 3, max = 40) @Pattern(regexp = "^[\\p{L}\\p{N} ._-]+$", message = "Solo letras, números, espacios, punto, guion y guion bajo")
            String nickname,
            @NotBlank @Size(max = 24)
            @Pattern(regexp = "^(?:\\+?57[\\s()-]*)?(?:[0-9][\\s()-]*){10}$", message = "Ingresa un teléfono colombiano de 10 dígitos, con o sin +57")
            String phone,
            @NotBlank @Email @Size(max = 160) String email,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MSG) String password,
            @NotNull @DecimalMin("30") @DecimalMax("300") Double weightKg,
            @NotNull @Min(100) @Max(250) Integer heightCm,
            @NotNull @Past LocalDate birthDate,
            @NotNull StrengthReferenceSex strengthReferenceSex,
            boolean whatsappOptIn) {}

    /** RF-02: login con teléfono o correo. */
    public record LoginRequest(@NotBlank String identifier, @NotBlank String password, Boolean rememberMe) {
        public LoginRequest {
            if (rememberMe == null) {
                rememberMe = true;
            }
        }
    }

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record AuthResponse(String accessToken, String refreshToken, long expiresIn, UserSummary user) {}

    public record ForgotPasswordRequest(@NotBlank @Email @Size(max = 160) String identifier) {}

    public record ResetPasswordRequest(
            @NotBlank @Email @Size(max = 160) String identifier,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = "El código tiene 6 dígitos") String code,
            @NotBlank @Pattern(regexp = PASSWORD_REGEX, message = PASSWORD_MSG) String newPassword) {}

    public record AvailabilityResponse(boolean available) {}
}
