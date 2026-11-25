package com.berserkgym.whatsapp;

import java.net.http.HttpClient;
import java.time.Duration;
import java.util.regex.Pattern;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Component
public class WahaClient {

    private static final Pattern COLOMBIAN_MOBILE = Pattern.compile("\\+573\\d{9}");

    private final WhatsAppProperties properties;
    private final RestClient restClient;

    public WahaClient(WhatsAppProperties properties) {
        this.properties = properties;
        if (properties.enabled() && (isBlank(properties.apiUrl()) || isBlank(properties.apiKey())
                || isBlank(properties.session()))) {
            throw new IllegalStateException("WAHA_ENABLED=true requiere WAHA_API_URL, WAHA_API_KEY y WAHA_SESSION.");
        }
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(10));
        this.restClient = RestClient.builder()
                .baseUrl(properties.apiUrl())
                .requestFactory(requestFactory)
                .build();
    }

    public boolean isEnabled() {
        return properties.enabled();
    }

    public static String chatIdFromPhone(String phone) {
        if (phone == null || !COLOMBIAN_MOBILE.matcher(phone).matches()) {
            throw new IllegalArgumentException("Invalid Colombian mobile number");
        }
        return phone.substring(1) + "@c.us";
    }

    public void sendText(String phone, String text) {
        sendChatText(chatIdFromPhone(phone), text);
    }

    public void sendChatText(String chatId, String text) {
        if (!properties.enabled()) {
            throw new IllegalStateException("WAHA está deshabilitado.");
        }
        try {
            restClient.post()
                    .uri("/api/sendText")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("X-Api-Key", properties.apiKey())
                    .body(new SendTextRequest(properties.session(), chatId, text))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            int status = ex.getStatusCode().value();
            boolean transientFailure = status == 408 || status == 425 || status == 429 || status >= 500;
            throw new WahaDeliveryException(transientFailure, "HTTP_" + status);
        } catch (ResourceAccessException ex) {
            throw new WahaDeliveryException(true, "NETWORK_ERROR");
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private record SendTextRequest(String session, String chatId, String text) {}
}
