package com.berserkgym.auth;

/** Canales de salida para mensajes transaccionales de recuperación de cuenta. */
public interface MessageSender {

    void sendSms(String phone, String text);

    void sendEmail(String to, String subject, String text, String html);

    /** {@code true} si hay un proveedor SMS real configurado. */
    boolean smsEnabled();

    /** {@code true} si Gmail API está configurada para enviar correos. */
    boolean emailEnabled();
}
