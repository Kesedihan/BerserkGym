package com.berserkgym.whatsapp;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

public final class WhatsAppLinkBuilder {

    private WhatsAppLinkBuilder() {}

    public static String build(String phone, String message) {
        if (phone == null || message == null || message.isBlank()) {
            return null;
        }
        String digits = phone.replaceAll("\\D", "");
        if (digits.matches("\\d{10}")) {
            digits = "57" + digits;
        } else if (!digits.matches("57\\d{10}")) {
            return null;
        }
        String encodedMessage = URLEncoder.encode(message, StandardCharsets.UTF_8).replace("+", "%20");
        return "https://wa.me/" + digits + "?text=" + encodedMessage;
    }
}
