package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.berserkgym.common.ApiException;
import org.junit.jupiter.api.Test;

class ExerciseVideoUrlTest {

    @Test
    void acceptsHttpVideoLinksAndTrimsWhitespace() {
        assertThat(ExerciseController.validatedVideoUrl(" https://youtu.be/example "))
                .isEqualTo("https://youtu.be/example");
    }

    @Test
    void rejectsNonHttpLinks() {
        assertThatThrownBy(() -> ExerciseController.validatedVideoUrl("javascript:alert(1)"))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("enlace de video válido");
    }
}
