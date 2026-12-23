-- Add studio WhatsApp number defaulting to +254113897004 for OpenWA integration & direct WhatsApp link
ALTER TABLE business_settings
    ADD COLUMN IF NOT EXISTS whatsapp_phone VARCHAR(40) NOT NULL DEFAULT '+254113897004';

UPDATE business_settings
SET whatsapp_phone = '+254113897004'
WHERE whatsapp_phone IS NULL OR TRIM(whatsapp_phone) = '';

UPDATE business_settings
SET phone = '+254113897004'
WHERE phone = '+254 700 000 000';
