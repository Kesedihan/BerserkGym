package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

class DefaultMessageSenderTest {

    @Test
    void enablesEmailOnlyWhenGmailOAuthAndSenderAreConfigured() {
        DefaultMessageSender configured = new DefaultMessageSender(
                "client-id", "client-secret", "refresh-token", "gym@gmail.com",
                "", "", "", new ObjectMapper());
        DefaultMessageSender missingRefreshToken = new DefaultMessageSender(
                "client-id", "client-secret", "", "gym@gmail.com",
                "", "", "", new ObjectMapper());

        assertThat(configured.emailEnabled()).isTrue();
        assertThat(missingRefreshToken.emailEnabled()).isFalse();
    }
}
