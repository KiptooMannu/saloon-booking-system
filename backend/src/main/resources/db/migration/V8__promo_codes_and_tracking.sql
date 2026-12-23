-- Promo codes table for real server-side discounts in /book
CREATE TABLE IF NOT EXISTS promo_codes (
    id VARCHAR(80) PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    description VARCHAR(200) NOT NULL DEFAULT '',
    discount_type VARCHAR(20) NOT NULL, -- PERCENT | FIXED
    discount_value NUMERIC(12,2) NOT NULL,
    max_uses INTEGER,
    used_count INTEGER NOT NULL DEFAULT 0,
    expires_at DATE,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_promo_codes_code_active ON promo_codes(code, active);

-- Track applied promo & discount snapshot on appointments
ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS promo_code VARCHAR(40),
    ADD COLUMN IF NOT EXISTS discount_amount_kes NUMERIC(12,2) NOT NULL DEFAULT 0;
