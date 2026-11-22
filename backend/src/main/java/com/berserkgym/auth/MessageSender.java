package com.berserkgym.auth;

/**
 * Canal de salida para mensajes transaccionales (código de recuperación por SMS o email).
 * La implementación ({@link DefaultMessageSender}) usa SMTP y Twilio cuando están configurados
 * y, si no, escribe el mensaje en el log.
 */
public interface MessageSender {

    void sendSms(String phone, String text);

    void sendEmail(String to, String subject, String text);

    /** {@code true} si hay un proveedor SMS real configurado. */
    boolean smsEnabled();

    /** {@code true} si hay un servidor SMTP real configurado. */
    boolean emailEnabled();
}
