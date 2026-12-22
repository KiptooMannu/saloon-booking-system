CREATE INDEX IF NOT EXISTS idx_services_category_active_name
    ON services (category_id, active, name);

CREATE INDEX IF NOT EXISTS idx_employee_services_service
    ON employee_services (service_id, employee_id);

CREATE INDEX IF NOT EXISTS idx_employees_active_name
    ON employees (active, full_name);

CREATE INDEX IF NOT EXISTS idx_customers_registration_date
    ON customers (registration_date DESC);

CREATE INDEX IF NOT EXISTS idx_customers_preferred_employee
    ON customers (preferred_employee_id);

CREATE INDEX IF NOT EXISTS idx_appointments_employee_date_time
    ON appointments (employee_id, appointment_date, start_time);

CREATE INDEX IF NOT EXISTS idx_appointments_customer_date_time
    ON appointments (customer_id, appointment_date DESC, start_time DESC);

CREATE INDEX IF NOT EXISTS idx_appointments_date_status
    ON appointments (appointment_date, status);

CREATE INDEX IF NOT EXISTS idx_appointments_service
    ON appointments (service_id);

CREATE INDEX IF NOT EXISTS idx_payments_paid_at
    ON payments (paid_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_email
    ON notifications (lower(recipient_email), sent_at DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_customer_created
    ON reviews (customer_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_reviews_employee_created
    ON reviews (employee_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
    ON audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
    ON audit_logs (entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_users_role_active
    ON users (role, active);
