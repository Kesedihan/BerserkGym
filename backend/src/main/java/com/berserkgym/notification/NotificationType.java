package com.berserkgym.notification;

public enum NotificationType {
    PAYMENT_REMINDER,
    MEMBERSHIP_EXPIRY_ALERT,
    PLAN_RENEWED,
    ROUTINE_ASSIGNED,
    EQUIPMENT_STATUS,
    RANK_UP,
    LEVEL_UP,
    CHALLENGE_COMPLETED,
    FRIEND_REQUEST,
    FRIEND_ACCEPTED,
    WORKOUT_LIKE,
    WORKOUT_COMMENT,
    GENERAL;

    public boolean requiredForPush() {
        return this == MEMBERSHIP_EXPIRY_ALERT || this == PLAN_RENEWED;
    }
}
