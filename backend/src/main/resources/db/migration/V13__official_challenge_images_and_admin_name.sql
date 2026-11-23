ALTER TABLE challenges
    ALTER COLUMN image_url TYPE TEXT;

UPDATE users AS admin
SET full_name = 'Administrador BerserkGym',
    nickname = CASE
        WHEN EXISTS (
            SELECT 1
            FROM users AS existing
            WHERE existing.id <> admin.id
              AND lower(existing.nickname) = lower('AdminBerserkGym')
        ) THEN 'AdminBerserkGym' || admin.id::text
        ELSE 'AdminBerserkGym'
    END
WHERE admin.role = 'ADMIN'
  AND lower(admin.nickname) = lower('CoachDiego');
