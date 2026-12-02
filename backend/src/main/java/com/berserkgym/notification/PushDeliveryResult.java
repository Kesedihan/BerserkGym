package com.berserkgym.notification;

import java.util.List;

public record PushDeliveryResult(Status status, List<String> invalidIdentifiers) {

    public enum Status {
        SENT,
        SKIPPED_UNCONFIGURED,
        NO_SUBSCRIPTIONS,
        NOT_REQUESTED,
        DISABLED_BY_PREFERENCE,
        FAILED
    }

    public PushDeliveryResult {
        invalidIdentifiers = List.copyOf(invalidIdentifiers);
    }

    public boolean delivered() {
        return status == Status.SENT;
    }

    public static PushDeliveryResult sent(List<String> invalidIdentifiers) {
        return new PushDeliveryResult(Status.SENT, invalidIdentifiers);
    }

    public static PushDeliveryResult skippedUnconfigured() {
        return new PushDeliveryResult(Status.SKIPPED_UNCONFIGURED, List.of());
    }

    public static PushDeliveryResult noSubscriptions() {
        return new PushDeliveryResult(Status.NO_SUBSCRIPTIONS, List.of());
    }

    public static PushDeliveryResult notRequested() {
        return new PushDeliveryResult(Status.NOT_REQUESTED, List.of());
    }

    public static PushDeliveryResult disabledByPreference() {
        return new PushDeliveryResult(Status.DISABLED_BY_PREFERENCE, List.of());
    }

    public static PushDeliveryResult failed(List<String> invalidIdentifiers) {
        return new PushDeliveryResult(Status.FAILED, invalidIdentifiers);
    }
}
