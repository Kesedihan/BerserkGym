package com.berserkgym.exercise;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class ExerciseVideoValidationTest {

    @Test
    void acceptsOnlyRecognizedMp4AndWebmSignatures() {
        byte[] mp4 = new byte[] {0, 0, 0, 0, 'f', 't', 'y', 'p'};
        byte[] webm = new byte[] {(byte) 0x1a, 0x45, (byte) 0xdf, (byte) 0xa3};

        assertThat(ExerciseController.validVideo("video/mp4", mp4)).isTrue();
        assertThat(ExerciseController.validVideo("video/webm", webm)).isTrue();
        assertThat(ExerciseController.validVideo("video/mp4", webm)).isFalse();
    }
}
