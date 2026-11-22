package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AuthPhoneNormalizationTest {

    @Test
    void normalizesColombianNationalNumbersToE164() {
        assertThat(AuthService.normalizePhone("300 123 4567")).isEqualTo("+573001234567");
        assertThat(AuthService.normalizePhone("57 300 123 4567")).isEqualTo("+573001234567");
        assertThat(AuthService.normalizePhone("+57 (300) 123-4567")).isEqualTo("+573001234567");
    }

    @Test
    void preservesExistingInternationalNumbers() {
        assertThat(AuthService.normalizePhone("+34612345678")).isEqualTo("+34612345678");
    }
}
