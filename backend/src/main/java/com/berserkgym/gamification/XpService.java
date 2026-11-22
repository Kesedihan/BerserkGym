package com.berserkgym.gamification;

import com.berserkgym.notification.NotificationService;
import com.berserkgym.notification.NotificationType;
import com.berserkgym.user.User;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class XpService {

    private final NotificationService notifications;

    public XpService(NotificationService notifications) {
        this.notifications = notifications;
    }

    public record LevelInfo(int level, String title, int xp, int xpInLevel, int xpPerLevel, int xpToNext) {
        public static LevelInfo of(int xp) {
            int level = RankRules.globalLevel(xp);
            int inLevel = xp % RankRules.XP_PER_LEVEL;
            return new LevelInfo(level, RankRules.title(level), xp, inLevel, RankRules.XP_PER_LEVEL, RankRules.XP_PER_LEVEL - inLevel);
        }
    }

    /** Suma XP y avisa si sube de nivel global. Devuelve el nuevo nivel. */
    @Transactional
    public int add(User user, int amount) {
        if (amount <= 0) {
            return RankRules.globalLevel(user.getXp());
        }
        int before = RankRules.globalLevel(user.getXp());
        user.setXp(user.getXp() + amount);
        int after = RankRules.globalLevel(user.getXp());
        if (after > before) {
            notifications.notify(user, NotificationType.LEVEL_UP, "¡Subiste de nivel!",
                    "Ahora eres " + RankRules.title(after) + " · Nivel " + "%02d".formatted(after), false);
        }
        return after;
    }
}
