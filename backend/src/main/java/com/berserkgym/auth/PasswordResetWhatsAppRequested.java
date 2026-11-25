package com.berserkgym.auth;

public record PasswordResetWhatsAppRequested(String phone, String message,
                                             String fallbackEmail, String fallbackSubject,
                                             String fallbackText) {}
