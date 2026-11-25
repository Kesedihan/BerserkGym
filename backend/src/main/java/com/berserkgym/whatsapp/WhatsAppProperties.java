package com.berserkgym.whatsapp;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

@ConfigurationProperties(prefix = "app.whatsapp")
@Validated
public record WhatsAppProperties(
        boolean enabled,
        String apiUrl,
        String apiKey,
        String session,
        @Min(1) @Max(5)
        int batchSize,
        @Min(1000)
        long pollIntervalMs,
        @Min(0) @Max(10000)
        long sendDelayMs) {}
