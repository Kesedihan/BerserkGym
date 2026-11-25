package com.berserkgym.auth;

/**
 * Canales de salida para mensajes transaccionales de recuperación de cuenta.
 * La implementación ({@link DefaultMessageSender}) usa SMTP, Twilio y WAHA cuando están
 * configurados y, si no, conserva el comportamiento local de registro en el log.
 */
public interface MessageSender {

    void sendSms(String phone, String text);

    void sendEmail(String to, String subject, String text);

    /** {@code true} si hay un proveedor SMS real configurado. */
    boolean smsEnabled();

    /** {@code true} si hay un servidor SMTP real configurado. */
    boolean emailEnabled();

    /** {@code true} si WAHA está habilitado para recuperación por WhatsApp. */
    boolean whatsappEnabled();

    /** Envía un mensaje transaccional directamente, sin guardarlo en la outbox. */
    boolean sendWhatsApp(String phone, String text);
}
