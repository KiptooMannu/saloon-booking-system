CREATE TABLE users (
    id VARCHAR(64) PRIMARY KEY,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(40) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'EMPLOYEE', 'CUSTOMER')),
    avatar_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE categories (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(120) NOT NULL UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE services (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(160) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    category_id VARCHAR(64) NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    price_kes NUMERIC(12, 2) NOT NULL CHECK (price_kes >= 0),
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes >= 10),
    image_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE employees (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    full_name VARCHAR(160) NOT NULL,
    email VARCHAR(190) NOT NULL UNIQUE,
    phone VARCHAR(40) NOT NULL,
    specialization VARCHAR(160) NOT NULL DEFAULT '',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url VARCHAR(500),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE employee_services (
    employee_id VARCHAR(64) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    service_id VARCHAR(64) NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    PRIMARY KEY (employee_id, service_id)
);

CREATE TABLE working_hours (
    id VARCHAR(64) PRIMARY KEY,
    employee_id VARCHAR(64) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    is_working BOOLEAN NOT NULL DEFAULT TRUE,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    break_start TIME,
    break_end TIME,
    UNIQUE (employee_id, day_of_week)
);

CREATE TABLE time_off (
    id VARCHAR(64) PRIMARY KEY,
    employee_id VARCHAR(64) NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    reason VARCHAR(255) NOT NULL,
    type VARCHAR(20) NOT NULL CHECK (type IN ('LEAVE', 'BREAK', 'BLOCKED'))
);

CREATE TABLE customers (
    id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) UNIQUE REFERENCES users(id) ON DELETE SET NULL,
    full_name VARCHAR(160) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    email VARCHAR(190),
    avatar_url VARCHAR(500),
    registration_date DATE NOT NULL DEFAULT CURRENT_DATE,
    preferred_employee_id VARCHAR(64) REFERENCES employees(id) ON DELETE SET NULL,
    preferences TEXT NOT NULL DEFAULT '',
    internal_notes TEXT NOT NULL DEFAULT '',
    is_walk_in_only BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE appointments (
    id VARCHAR(64) PRIMARY KEY,
    booking_reference VARCHAR(40) NOT NULL UNIQUE,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    employee_id VARCHAR(64) NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    service_id VARCHAR(64) NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    appointment_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED', 'REJECTED', 'NO_SHOW')),
    is_walk_in BOOLEAN NOT NULL DEFAULT FALSE,
    notes TEXT NOT NULL DEFAULT '',
    cancellation_reason TEXT,
    price_snapshot_kes NUMERIC(12, 2) NOT NULL CHECK (price_snapshot_kes >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE payments (
    id VARCHAR(64) PRIMARY KEY,
    appointment_id VARCHAR(64) NOT NULL REFERENCES appointments(id) ON DELETE RESTRICT,
    amount_kes NUMERIC(12, 2) NOT NULL CHECK (amount_kes > 0),
    method VARCHAR(20) NOT NULL CHECK (method IN ('CASH', 'MPESA', 'CARD')),
    reference VARCHAR(120) NOT NULL,
    paid_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    recorded_by_user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    notes TEXT NOT NULL DEFAULT '',
    is_refunded BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE notifications (
    id VARCHAR(64) PRIMARY KEY,
    appointment_id VARCHAR(64) REFERENCES appointments(id) ON DELETE SET NULL,
    recipient_user_id VARCHAR(64) REFERENCES users(id) ON DELETE SET NULL,
    recipient_email VARCHAR(190) NOT NULL,
    recipient_name VARCHAR(160) NOT NULL,
    type VARCHAR(40) NOT NULL,
    channel VARCHAR(20) NOT NULL DEFAULT 'EMAIL',
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'SENT',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reviews (
    id VARCHAR(64) PRIMARY KEY,
    appointment_id VARCHAR(64) NOT NULL UNIQUE REFERENCES appointments(id) ON DELETE CASCADE,
    customer_id VARCHAR(64) NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    employee_id VARCHAR(64) NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
    service_id VARCHAR(64) NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT NOT NULL,
    admin_response TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    responded_at TIMESTAMPTZ
);

CREATE TABLE business_settings (
    id VARCHAR(64) PRIMARY KEY,
    business_name VARCHAR(160) NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    logo_url VARCHAR(500) NOT NULL DEFAULT '/images/logo/salonflow-logo.svg',
    location VARCHAR(255) NOT NULL,
    phone VARCHAR(40) NOT NULL,
    email VARCHAR(190) NOT NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'KES',
    opening_time TIME NOT NULL,
    closing_time TIME NOT NULL,
    buffer_minutes INTEGER NOT NULL DEFAULT 15 CHECK (buffer_minutes >= 0),
    cancellation_cutoff_hours INTEGER NOT NULL DEFAULT 6 CHECK (cancellation_cutoff_hours >= 0),
    advance_booking_days_limit INTEGER NOT NULL DEFAULT 30 CHECK (advance_booking_days_limit >= 1),
    booking_mode VARCHAR(30) NOT NULL CHECK (booking_mode IN ('MANUAL_APPROVAL', 'AUTO_CONFIRM')),
    accept_cash BOOLEAN NOT NULL DEFAULT TRUE,
    accept_manual_mpesa BOOLEAN NOT NULL DEFAULT TRUE,
    accept_card BOOLEAN NOT NULL DEFAULT TRUE,
    mpesa_paybill_or_till VARCHAR(160) NOT NULL DEFAULT ''
);

CREATE TABLE business_working_days (
    settings_id VARCHAR(64) NOT NULL REFERENCES business_settings(id) ON DELETE CASCADE,
    day_of_week INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
    PRIMARY KEY (settings_id, day_of_week)
);

CREATE TABLE business_public_holidays (
    settings_id VARCHAR(64) NOT NULL REFERENCES business_settings(id) ON DELETE CASCADE,
    holiday_date DATE NOT NULL,
    PRIMARY KEY (settings_id, holiday_date)
);

CREATE TABLE audit_logs (
    id VARCHAR(64) PRIMARY KEY,
    actor_user_id VARCHAR(64) NOT NULL,
    actor_name VARCHAR(160) NOT NULL,
    actor_role VARCHAR(20) NOT NULL,
    action VARCHAR(60) NOT NULL,
    entity_type VARCHAR(30) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    summary TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_appointments_emp_date ON appointments (employee_id, appointment_date);
CREATE INDEX idx_appointments_cust ON appointments (customer_id);
CREATE INDEX idx_appointments_status ON appointments (status);
CREATE INDEX idx_payments_appointment ON payments (appointment_id);
CREATE INDEX idx_notifications_recipient ON notifications (recipient_user_id, sent_at DESC);
CREATE INDEX idx_time_off_emp_dates ON time_off (employee_id, start_date, end_date);
