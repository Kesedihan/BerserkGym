package com.berserkgym.common;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Base64;
import org.junit.jupiter.api.Test;

class ImageDataUrlsTest {

    @Test
    void acceptsWebpAndExistingJpegDataUrlsWithinTheUploadLimit() {
        String encoded = Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_UPLOAD_BYTES]);
        String webp = "data:image/webp;base64," + encoded;
        String jpeg = "data:image/jpeg;base64," + encoded;

        assertThatCode(() -> ImageDataUrls.validateUpload(webp)).doesNotThrowAnyException();
        assertThatCode(() -> ImageDataUrls.validateUpload(jpeg)).doesNotThrowAnyException();
    }

    @Test
    void acceptsWorkoutPhotosUpToTwoMegabytes() {
        String image = "data:image/jpeg;base64,"
                + Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES]);

        assertThatCode(() -> ImageDataUrls.validateUpload(image, ImageDataUrls.MAX_WORKOUT_UPLOAD_BYTES,
                ImageDataUrls.MAX_WORKOUT_DATA_URL_CHARS)).doesNotThrowAnyException();
    }

    @Test
    void rejectsUnsupportedDataUrlsAndOversizedImages() {
        assertThatThrownBy(() -> ImageDataUrls.validateUpload("data:image/svg+xml;base64,PHN2Zz4="))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("JPG, PNG o WebP");

        String oversized = "data:image/jpeg;base64,"
                + Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_UPLOAD_BYTES + 1]);
        assertThatThrownBy(() -> ImageDataUrls.validateUpload(oversized))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("450 KB");
    }

    @Test
    void enforcesTheSmallerAvatarUploadLimit() {
        String oversizedAvatar = "data:image/jpeg;base64,"
                + Base64.getEncoder().encodeToString(new byte[ImageDataUrls.MAX_AVATAR_UPLOAD_BYTES + 1]);

        assertThatThrownBy(() -> ImageDataUrls.validateReference(oversizedAvatar, ImageDataUrls.MAX_AVATAR_UPLOAD_BYTES))
                .isInstanceOf(ApiException.class)
                .hasMessageContaining("100 KB");
    }
}
