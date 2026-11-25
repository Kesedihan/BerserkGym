package com.berserkgym.whatsapp;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;

class WahaClientTest {

    @Test
    void convertsNormalizedColombianMobileToWahaChatId() {
        assertThat(WahaClient.chatIdFromPhone("+573001234567")).isEqualTo("573001234567@c.us");
    }

    @Test
    void rejectsNonColombianAndNonMobileNumbers() {
        assertThatIllegalArgumentException().isThrownBy(() -> WahaClient.chatIdFromPhone("+34612345678"));
        assertThatIllegalArgumentException().isThrownBy(() -> WahaClient.chatIdFromPhone("+576011234567"));
        assertThatIllegalArgumentException().isThrownBy(() -> WahaClient.chatIdFromPhone("3001234567"));
    }
}
