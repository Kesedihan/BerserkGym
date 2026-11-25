package com.berserkgym.whatsapp;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class WhatsAppLinkBuilderTest {

    @Test
    void buildsColombianClickToChatLinkAndEncodesTheMessage() {
        assertThat(WhatsAppLinkBuilder.build("300 123 4567", "Hola María, vence hoy."))
                .isEqualTo("https://wa.me/573001234567?text=Hola%20Mar%C3%ADa%2C%20vence%20hoy.");
    }

    @Test
    void rejectsNonColombianOrIncompleteNumbers() {
        assertThat(WhatsAppLinkBuilder.build("+34612345678", "Hola")).isNull();
        assertThat(WhatsAppLinkBuilder.build("300123", "Hola")).isNull();
    }
}
