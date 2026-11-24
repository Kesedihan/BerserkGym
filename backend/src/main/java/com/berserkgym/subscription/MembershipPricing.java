package com.berserkgym.subscription;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "membership_pricing")
@Getter
@Setter
@NoArgsConstructor
public class MembershipPricing {

    @Id
    private Long id = 1L;

    @Column(name = "daily_fee", nullable = false)
    private BigDecimal dailyFee;

    @Column(name = "weekly_fee", nullable = false)
    private BigDecimal weeklyFee;

    @Column(name = "fortnightly_fee", nullable = false)
    private BigDecimal fortnightlyFee;

    @Column(name = "monthly_fee", nullable = false)
    private BigDecimal monthlyFee;

    @Column(name = "daily_plan_name", nullable = false, length = 80)
    private String dailyPlanName;

    @Column(name = "weekly_plan_name", nullable = false, length = 80)
    private String weeklyPlanName;

    @Column(name = "fortnightly_plan_name", nullable = false, length = 80)
    private String fortnightlyPlanName;

    @Column(name = "monthly_plan_name", nullable = false, length = 80)
    private String monthlyPlanName;

    public BigDecimal feeFor(MembershipTerm term) {
        return switch (term) {
            case DAY -> dailyFee;
            case WEEK -> weeklyFee;
            case FORTNIGHT -> fortnightlyFee;
            case MONTH -> monthlyFee;
        };
    }

    public String planNameFor(MembershipTerm term) {
        return switch (term) {
            case DAY -> dailyPlanName;
            case WEEK -> weeklyPlanName;
            case FORTNIGHT -> fortnightlyPlanName;
            case MONTH -> monthlyPlanName;
        };
    }
}
