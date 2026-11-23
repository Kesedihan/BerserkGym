ALTER TABLE users
    ALTER COLUMN strength_reference_sex TYPE CHAR(1)
    USING strength_reference_sex::CHAR(1);
