package com.berserkgym.challenge;

/**
 * Tipos de objetivo (RF-12). El volumen es colectivo: todos los participantes alimentan una barra
 * compartida (CU-03 paso 5, "La Conquista: 100.000 kg"). Días entrenados, peso máximo y asistencia consecutiva
 * son individuales: cada participante debe alcanzar la meta por sí mismo ("Operación: 20 sesiones").
 */
public enum GoalType {
    VOLUME_KG("kg", true),
    DAYS_TRAINED("días", false),
    ONE_RM("kg", false),
    CONSECUTIVE_ATTENDANCE("días", false);

    private final String unit;
    private final boolean collective;

    GoalType(String unit, boolean collective) {
        this.unit = unit;
        this.collective = collective;
    }

    public String unit() {
        return unit;
    }

    public boolean isCollective() {
        return collective;
    }
}
