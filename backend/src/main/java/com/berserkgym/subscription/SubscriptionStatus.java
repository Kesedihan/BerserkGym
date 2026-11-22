package com.berserkgym.subscription;

/**
 * Estado de la mensualidad (RF-04 / HU-02).
 * <ul>
 *   <li>ACTIVE: quedan más días que el umbral (por defecto 5) -> barra limpia con mensaje motivacional.</li>
 *   <li>EXPIRING: entre 0 y el umbral -> barra naranja "Por vencer". Aún tiene acceso.</li>
 *   <li>EXPIRED: la fecha de vencimiento ya pasó o nunca pagó -> barra roja "Vencida", sin acceso.</li>
 * </ul>
 */
public enum SubscriptionStatus {
    ACTIVE,
    EXPIRING,
    EXPIRED;

    public boolean allowsAccess() {
        return this != EXPIRED;
    }
}
