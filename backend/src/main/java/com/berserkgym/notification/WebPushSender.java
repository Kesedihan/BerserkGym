package com.berserkgym.notification;

import java.util.List;
import java.util.Map;

public interface WebPushSender {

    PushDeliveryResult send(List<DeviceToken> subscriptions, String title, String body, Map<String, String> data);
}
