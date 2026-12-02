package com.berserkgym.auth;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

class DefaultMessageSenderTest {

    @Test
    void enablesEmailOnlyWhenGmailOAuthAndSenderAreConfigured() {
        DefaultMessageSender configured = new DefaultMessageSender(
                "client-id", "client-secret", "refresh-token", "gym@gmail.com",
                "", "", "", JsonMapper.builder().build());
        DefaultMessageSender missingRefreshToken = new DefaultMessageSender(
                "client-id", "client-secret", "", "gym@gmail.com",
                "", "", "", JsonMapper.builder().build());

        assertThat(configured.emailEnabled()).isTrue();
        assertThat(missingRefreshToken.emailEnabled()).isFalse();
    }
}
