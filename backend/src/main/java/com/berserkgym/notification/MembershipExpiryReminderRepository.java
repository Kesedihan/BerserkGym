package com.berserkgym.notification;

import java.time.LocalDate;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class MembershipExpiryReminderRepository {

    private final JdbcTemplate jdbc;

    public MembershipExpiryReminderRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean claim(Long userId, LocalDate expiresAt, String reminderType) {
        return jdbc.update("""
                insert into membership_expiry_reminders (user_id, expires_at, reminder_type)
                values (?, ?, ?)
                on conflict (user_id, expires_at, reminder_type) do nothing
                """, userId, expiresAt, reminderType) == 1;
    }

    public void release(Long userId, LocalDate expiresAt, String reminderType) {
        jdbc.update("""
                delete from membership_expiry_reminders
                where user_id = ? and expires_at = ? and reminder_type = ?
                """, userId, expiresAt, reminderType);
    }
}
