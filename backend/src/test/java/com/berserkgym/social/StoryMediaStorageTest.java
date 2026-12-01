package com.berserkgym.social;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpRequest;
import org.junit.jupiter.api.Test;

class StoryMediaStorageTest {

    @Test
    void prefixesStorageApiPathWhenResolvingSupabaseSignedUrl() {
        assertThat(StoryMediaStorage.absoluteSignedUrl(
                "https://project.supabase.co",
                "/object/sign/berserk-stories/7/photo.jpg?token=secret"))
                .isEqualTo("https://project.supabase.co/storage/v1/object/sign/berserk-stories/7/photo.jpg?token=secret");
    }

    @Test
    void keepsAbsoluteSignedUrlUnchanged() {
        String signedUrl = "https://cdn.example.com/photo.jpg?token=secret";

        assertThat(StoryMediaStorage.absoluteSignedUrl("https://project.supabase.co", signedUrl))
                .isEqualTo(signedUrl);
    }

    @Test
    void doesNotSendNewSecretKeyAsBearerToken() {
        HttpRequest request = StoryMediaStorage.addApiKeyHeaders(
                HttpRequest.newBuilder(URI.create("https://project.supabase.co/storage/v1/object/bucket/file.jpg")),
                "sb_secret_example").build();

        assertThat(request.headers().firstValue("apikey")).contains("sb_secret_example");
        assertThat(request.headers().firstValue("Authorization")).isEmpty();
    }

    @Test
    void sendsLegacyServiceRoleJwtAsBearerToken() {
        HttpRequest request = StoryMediaStorage.addApiKeyHeaders(
                HttpRequest.newBuilder(URI.create("https://project.supabase.co/storage/v1/object/bucket/file.jpg")),
                "eyJ.eyJ.signature").build();

        assertThat(request.headers().firstValue("apikey")).contains("eyJ.eyJ.signature");
        assertThat(request.headers().firstValue("Authorization")).contains("Bearer eyJ.eyJ.signature");
    }
}
