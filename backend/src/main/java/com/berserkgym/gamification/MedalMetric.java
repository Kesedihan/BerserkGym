package com.berserkgym.gamification;

public enum MedalMetric {
    WORKOUTS("Entrenos acumulados"),
    MONTHLY_WORKOUTS("Entrenos del mes"),
    STREAK("Mejor racha en días"),
    VOLUME_KG("Volumen histórico en kg"),
    CHALLENGES("Retos completados"),
    FRIENDS("Amigos");

    private final String label;

    MedalMetric(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
