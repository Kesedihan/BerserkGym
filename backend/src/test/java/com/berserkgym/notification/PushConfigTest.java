package com.berserkgym.notification;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.berserkgym.common.AppProperties;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class PushConfigTest {

    @Test
    void productionStartupRequiresFirebaseCredentials() {
        AppProperties properties = new AppProperties("UTC", null, List.of(), null, null, null,
                new AppProperties.Push(""));
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("prod");

        assertThatThrownBy(() -> new PushConfig().pushSender(properties, environment))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("FCM_CREDENTIALS_PATH");
    }

    @Test
    void productionStartupRejectsAnInvalidCredentialPath() {
        AppProperties properties = new AppProperties("UTC", null, List.of(), null, null, null,
                new AppProperties.Push("C:\\missing\\firebase-service-account.json"));
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("prod");

        assertThatThrownBy(() -> new PushConfig().pushSender(properties, environment))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("credenciales FCM requeridas");
    }
}
