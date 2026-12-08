package com.berserkgym.common;

import java.net.URI;
import java.util.Base64;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public final class ImageDataUrls {

    public static final int MAX_UPLOAD_BYTES = 30 * 1024 * 1024;
    public static final int MAX_DATA_URL_CHARS = ((MAX_UPLOAD_BYTES + 2) / 3 * 4) + 128;
    public static final int MAX_WORKOUT_UPLOAD_BYTES = MAX_UPLOAD_BYTES;
    public static final int MAX_WORKOUT_DATA_URL_CHARS = ((MAX_WORKOUT_UPLOAD_BYTES + 2) / 3 * 4) + 128;
    public static final int MAX_AVATAR_UPLOAD_BYTES = MAX_UPLOAD_BYTES;
    public static final int MAX_AVATAR_DATA_URL_CHARS = MAX_DATA_URL_CHARS;

    private static final Pattern DATA_URL = Pattern.compile(
            "^data:image/(?:jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$");

    private ImageDataUrls() {}

    public static void validateReference(String value) {
        validateReference(value, MAX_UPLOAD_BYTES);
    }

    public static void validateReference(String value, int maxUploadBytes) {
        if (value == null || value.isBlank()) return;
        if (value.startsWith("data:")) {
            validateUpload(value, maxUploadBytes);
            return;
        }
        try {
            URI uri = URI.create(value);
            String scheme = uri.getScheme();
            if (value.length() > 500 || uri.getHost() == null
                    || !("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))) {
                throw invalidImage(maxUploadBytes);
            }
        } catch (IllegalArgumentException e) {
            throw invalidImage(maxUploadBytes);
        }
    }

    public static void validateUpload(String value) {
        validateUpload(value, MAX_UPLOAD_BYTES);
    }

    public static void validateUpload(String value, int maxUploadBytes) {
        validateUpload(value, maxUploadBytes, MAX_DATA_URL_CHARS);
    }

    public static void validateUpload(String value, int maxUploadBytes, int maxDataUrlChars) {
        if (value == null || value.length() > maxDataUrlChars) {
            throw invalidImage(maxUploadBytes);
        }
        Matcher matcher = DATA_URL.matcher(value);
        if (!matcher.matches()) {
            throw invalidImage(maxUploadBytes);
        }
        try {
            if (Base64.getDecoder().decode(matcher.group(1)).length > maxUploadBytes) {
                throw invalidImage(maxUploadBytes);
            }
        } catch (IllegalArgumentException e) {
            throw invalidImage(maxUploadBytes);
        }
    }

    private static ApiException invalidImage(int maxUploadBytes) {
        return ApiException.badRequest("INVALID_IMAGE", "La imagen debe ser JPG, PNG o WebP y pesar menos de "
                + Math.round(maxUploadBytes / 1000.0) + " KB");
    }
}
