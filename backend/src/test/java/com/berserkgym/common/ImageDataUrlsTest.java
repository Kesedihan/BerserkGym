package com.berserkgym.common;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class ImageDataUrlsTest {

    @Test
    void acceptsImagesLargerThanThePreviousUploadLimits() {
        String encoded = Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_UPLOAD_BYTES / 60]);
        String webp = "data:image/webp;base64," + encoded;
        String jpeg = "data:image/jpeg;base64," + encoded;
        String png = "data:image/png;base64," + encoded;

        assertThatCode(() -> ImageDataUrls.validateUpload(webp)).doesNotThrowAnyException();
        assertThatCode(() -> ImageDataUrls.validateUpload(jpeg)).doesNotThrowAnyException();
        assertThatCode(() -> ImageDataUrls.validateUpload(png)).doesNotThrowAnyException();
    }

    @Test
    void acceptsWorkoutPhotosLargerThanThePreviousLimit() {
        String image = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(new byte[2_000_001]);

        assertThatCode(() -> ImageDataUrls.validateUpload(image, ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES,
                ImageDataUrls.MAX_WORKOUT_DATA_URL_CHARS)).doesNotThrowAnyException();
    }

    @Test
    void rejectsUnsupportedDataUrls() {
        assertThatThrownBy(() -> ImageDataUrls.validateUpload("data:image/svg+xml;base64,PHN2Zz4="))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("JPG, PNG o WebP");
    }

    @Test
    void acceptsAvatarsLargerThanThePreviousLimit() {
        String oversizedAvatar = "data:image/jpeg;base64," + Base64.getEncoder().encodeToString(new byte[100_001]);

        assertThatCode(() -> ImageDataUrls.validateReference(oversizedAvatar, ImageDataUrls.MAX_AVATAR_UPLOAD_BYTES))
                .doesNotThrowAnyException();
    }
}
