package com.berserkgym.equipment;

public enum EquipmentStatus {
    AVAILABLE,
    MAINTENANCE,
    OUT_OF_SERVICE;

    public boolean isUsable() {
        return this == AVAILABLE;
    }
}
