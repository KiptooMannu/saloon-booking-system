-- Deposit / Booking Fee columns on appointments (defaults to 50% of price)
ALTER TABLE appointments
    ADD COLUMN IF NOT EXISTS deposit_amount_kes NUMERIC(12,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS deposit_paid BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS deposit_paid_at TIMESTAMPTZ;

UPDATE appointments
SET deposit_amount_kes = ROUND(price_snapshot_kes * 0.5, 2)
WHERE deposit_amount_kes = 0 AND price_snapshot_kes > 0;

-- Configurable deposit percent & payment instructions in business_settings
ALTER TABLE business_settings
    ADD COLUMN IF NOT EXISTS deposit_percent INTEGER NOT NULL DEFAULT 50,
    ADD COLUMN IF NOT EXISTS payment_instructions TEXT NOT NULL DEFAULT 'Please message our Studio Owner in Inbox to receive payment instructions and submit your 50% booking fee to confirm your appointment.';

-- Real-time Messaging: Conversations (Enquiries & Booking-Based Chats)
CREATE TABLE IF NOT EXISTS chat_conversations (
    id VARCHAR(80) PRIMARY KEY,
    type VARCHAR(20) NOT NULL,
    appointment_id VARCHAR(64) REFERENCES appointments(id) ON DELETE SET NULL,
    booking_reference VARCHAR(60),
    visitor_name VARCHAR(160) NOT NULL,
    visitor_email VARCHAR(190),
    visitor_phone VARCHAR(40),
    visitor_token VARCHAR(120) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    unread_admin_count INTEGER NOT NULL DEFAULT 0,
    last_message_preview TEXT NOT NULL DEFAULT '',
    last_message_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS chat_messages (
    id VARCHAR(80) PRIMARY KEY,
    conversation_id VARCHAR(80) NOT NULL REFERENCES chat_conversations(id) ON DELETE CASCADE,
    sender_role VARCHAR(20) NOT NULL,
    sender_name VARCHAR(160) NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_chat_conv_visitor_token ON chat_conversations(visitor_token);
CREATE INDEX IF NOT EXISTS idx_chat_conv_appointment_id ON chat_conversations(appointment_id);
CREATE INDEX IF NOT EXISTS idx_chat_conv_last_msg_at ON chat_conversations(last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv_created ON chat_messages(conversation_id, created_at ASC);
