package com.berserkgym.equipment;

import java.math.BigDecimal;

public interface MaintenanceCostTotalsProjection {
    BigDecimal getCost();
    BigDecimal getPaid();
}
