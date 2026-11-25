-- The project owner confirmed that all accounts present at deployment are test users.
UPDATE users
SET whatsapp_opt_in = TRUE,
    whatsapp_opt_in_at = now()
WHERE whatsapp_opt_in = FALSE
  AND created_at <= TIMESTAMPTZ '2026-11-24 21:24:58.215-05:00';
