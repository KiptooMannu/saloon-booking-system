-- Initial singleton studio settings required on first boot (configurable in Business Settings)
INSERT INTO business_settings (
    id,
    business_name,
    description,
    logo_url,
    location,
    phone,
    email,
    currency,
    opening_time,
    closing_time,
    buffer_minutes,
    cancellation_cutoff_hours,
    advance_booking_days_limit,
    booking_mode,
    accept_cash,
    accept_manual_mpesa,
    accept_card,
    mpesa_paybill_or_till
) VALUES (
    'default',
    'SalonFlow Beauty Studio',
    'Appointment booking and salon operations platform.',
    '/images/logo/salonflow-logo.svg',
    'Nairobi, Kenya',
    '+254 700 000 000',
    'hello@salonflow.app',
    'KES',
    '08:30:00',
    '18:30:00',
    15,
    6,
    30,
    'MANUAL_APPROVAL',
    TRUE,
    TRUE,
    TRUE,
    ''
) ON CONFLICT (id) DO NOTHING;

INSERT INTO business_working_days (settings_id, day_of_week) VALUES
    ('default', 1),
    ('default', 2),
    ('default', 3),
    ('default', 4),
    ('default', 5),
    ('default', 6)
ON CONFLICT DO NOTHING;
