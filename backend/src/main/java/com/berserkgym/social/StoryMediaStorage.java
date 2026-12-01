package com.berserkgym.social;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Component
public class StoryMediaStorage {

    private static final Logger log = LoggerFactory.getLogger(StoryMediaStorage.class);
    private final String baseUrl;
    private final String serviceKey;
    private final String bucket;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final JsonMapper objectMapper;

    public StoryMediaStorage(@Value("${berserk.storage.supabase-url:}") String baseUrl,
                             @Value("${berserk.storage.supabase-service-role-key:}") String serviceKey,
                             @Value("${berserk.storage.stories-bucket:berserk-stories}") String bucket,
                             JsonMapper objectMapper) {
        this.baseUrl = baseUrl == null ? "" : baseUrl.replaceAll("/+$", "");
        this.serviceKey = serviceKey == null ? "" : serviceKey;
        this.bucket = bucket;
        this.objectMapper = objectMapper;
    }

    public void upload(String path, byte[] content, String contentType) {
        send(objectRequest(path)
                .header("Content-Type", contentType)
                .header("x-upsert", "false")
                .POST(HttpRequest.BodyPublishers.ofByteArray(content))
                .build());
    }

    public String signedUrl(String path) {
        HttpRequest request = objectRequest(path, true)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"expiresIn\":3600}"))
                .build();
        HttpResponse<String> response = send(request);
        try {
            JsonNode signed = objectMapper.readTree(response.body()).get("signedURL");
            if (signed == null || !signed.isTextual()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "El almacenamiento no devolvió una URL firmada");
            }
            String value = signed.asText();
            return absoluteSignedUrl(baseUrl, value);
        } catch (JacksonException e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se pudo leer la respuesta del almacenamiento", e);
        }
    }

    public void delete(String path) {
        send(objectRequest(path).DELETE().build());
    }

    private HttpRequest.Builder objectRequest(String path) {
        return objectRequest(path, false);
    }

    private HttpRequest.Builder objectRequest(String path, boolean signed) {
        requireConfiguration();
        String encodedBucket = encode(bucket);
        String encodedPath = java.util.Arrays.stream(path.split("/"))
                .map(StoryMediaStorage::encode).collect(java.util.stream.Collectors.joining("/"));
        String operation = signed ? "/sign" : "";
        return addApiKeyHeaders(
                HttpRequest.newBuilder(URI.create(baseUrl + "/storage/v1/object" + operation + "/" + encodedBucket + "/" + encodedPath))
                        .timeout(Duration.ofSeconds(60)),
                serviceKey);
    }

    private HttpResponse<String> send(HttpRequest request) {
        try {
            HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.warn("Supabase Storage rechazó {} con HTTP {}", request.method(), response.statusCode());
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "El almacenamiento rechazó la operación (HTTP " + response.statusCode() + ")");
            }
            return response;
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "La operación de almacenamiento fue interrumpida", e);
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "No fue posible conectar con el almacenamiento de historias", e);
        }
    }

    private void requireConfiguration() {
        if (baseUrl.isBlank() || serviceKey.isBlank() || bucket.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Configura STORAGE_SUPABASE_URL, STORAGE_SUPABASE_SERVICE_ROLE_KEY y STORAGE_STORIES_BUCKET para usar historias");
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }

    static String absoluteSignedUrl(String baseUrl, String signedUrl) {
        if (signedUrl.startsWith("http://") || signedUrl.startsWith("https://")) {
            return signedUrl;
        }
        String path = signedUrl.startsWith("/storage/v1/")
                ? signedUrl
                : "/storage/v1/" + (signedUrl.startsWith("/") ? signedUrl.substring(1) : signedUrl);
        return baseUrl + path;
    }

    static HttpRequest.Builder addApiKeyHeaders(HttpRequest.Builder request, String apiKey) {
        request.header("apikey", apiKey);
        if (!apiKey.startsWith("sb_secret_")) {
            request.header("Authorization", "Bearer " + apiKey);
        }
        return request;
    }
}
