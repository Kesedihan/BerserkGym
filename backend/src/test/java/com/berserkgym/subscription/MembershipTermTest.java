package com.berserkgym.subscription;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class MembershipTermTest {

    @Test
    void addsConfiguredColombianMembershipPeriods() {
        LocalDate start = LocalDate.of(2026, 1, 31);

        assertThat(MembershipTerm.DAY.addTo(start)).isEqualTo(LocalDate.of(2026, 2, 1));
        assertThat(MembershipTerm.WEEK.addTo(start)).isEqualTo(LocalDate.of(2026, 2, 7));
        assertThat(MembershipTerm.FORTNIGHT.addTo(start)).isEqualTo(LocalDate.of(2026, 2, 15));
        assertThat(MembershipTerm.MONTH.addTo(start)).isEqualTo(LocalDate.of(2026, 2, 28));
    }
}
