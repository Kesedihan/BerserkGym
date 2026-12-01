package com.berserkgym.common;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class FuzzyTextSearchTest {

    @Test
    void matchesAccentsTyposAndAdjacentTranspositions() {
        assertThat(FuzzyTextSearch.matches("sentadila", "Sentadilla con barra")).isTrue();
        assertThat(FuzzyTextSearch.matches("jhon perez", "John Pérez")).isTrue();
    }

    @Test
    void rejectsUnrelatedTerms() {
        assertThat(FuzzyTextSearch.matches("peso muerto", "Press de banca")).isFalse();
        assertThat(FuzzyTextSearch.matches("---", "John Pérez")).isFalse();
    }
}
