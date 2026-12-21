package com.salonflow.config;

import java.math.BigDecimal;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Profile("dev")
@Component
@ConditionalOnProperty(prefix = "app.seed-demo", name = "enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;
    private final PasswordEncoder passwordEncoder;

    public DemoDataSeeder(JdbcTemplate jdbcTemplate, PasswordEncoder passwordEncoder) {
        this.jdbcTemplate = jdbcTemplate;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(ApplicationArguments args) {
        String demoPassword = passwordEncoder.encode("Demo@123");
        upsertUser("usr-demo-admin", "SalonFlow Administrator", "admin@salonflow.app",
            "+254700000001", demoPassword, "ADMIN");
        upsertUser("usr-demo-employee-1", "Grace Wanjiku", "grace@salonflow.app",
            "+254700000010", demoPassword, "EMPLOYEE");
        upsertUser("usr-demo-employee-2", "David Mwangi", "david@salonflow.app",
            "+254700000011", demoPassword, "EMPLOYEE");
        upsertUser("usr-demo-customer-1", "Amina Hassan", "amina@example.com",
            "+254700000020", demoPassword, "CUSTOMER");
        upsertUser("usr-demo-customer-2", "Brian Otieno", "brian.customer@example.com",
            "+254700000021", demoPassword, "CUSTOMER");

        jdbcTemplate.update("""
            INSERT INTO categories (id, name, description, sort_order)
            VALUES
                ('cat-hair', 'Hair Services', 'Cuts, styling, colour and treatments.', 1),
                ('cat-nails', 'Nail Services', 'Manicure, pedicure and nail art.', 2),
                ('cat-beauty', 'Beauty & Spa', 'Facials, makeup and spa treatments.', 3)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name,
                description = EXCLUDED.description, sort_order = EXCLUDED.sort_order
            """);

        upsertService("svc-cut", "Signature Haircut", "Consultation, wash and precision cut.", "cat-hair", "1800", 45, "/images/product/product-01.jpg");
        upsertService("svc-colour", "Hair Colour & Finish", "Full colour service with wash and finish.", "cat-hair", "4500", 90, "/images/cards/card-01.jpg");
        upsertService("svc-manicure", "Luxury Manicure", "Nail shaping, cuticle care and polish.", "cat-nails", "2200", 60, "/images/cards/card-02.jpg");
        upsertService("svc-pedicure", "Spa Pedicure", "Exfoliation, massage and polish.", "cat-nails", "2800", 75, "/images/cards/card-03.jpg");
        upsertService("svc-facial", "Glow Facial", "Deep cleanse and hydration facial.", "cat-beauty", "3500", 60, "/images/product/product-01.jpg");

        upsertEmployee("emp-grace", "usr-demo-employee-1", "Grace Wanjiku",
            "grace@salonflow.app", "+254700000010", "Hair Stylist",
            "Haircuts, styling and colour specialist.");
        upsertEmployee("emp-david", "usr-demo-employee-2", "David Mwangi",
            "david@salonflow.app", "+254700000011", "Nail & Beauty Specialist",
            "Nails, facials and beauty services.");

        jdbcTemplate.update("DELETE FROM employee_services WHERE employee_id IN ('emp-grace', 'emp-david')");
        jdbcTemplate.update("INSERT INTO employee_services (employee_id, service_id) VALUES ('emp-grace', 'svc-cut'), ('emp-grace', 'svc-colour'), ('emp-david', 'svc-manicure'), ('emp-david', 'svc-pedicure'), ('emp-david', 'svc-facial') ON CONFLICT DO NOTHING");

        jdbcTemplate.update("DELETE FROM working_hours WHERE employee_id IN ('emp-grace', 'emp-david')");
        for (int day = 1; day <= 6; day++) {
            jdbcTemplate.update("""
                INSERT INTO working_hours (id, employee_id, day_of_week, is_working, start_time, end_time, break_start, break_end)
                VALUES (?, ?, ?, TRUE, '08:30', '18:30', '13:00', '14:00')
                """, "wh-grace-" + day, "emp-grace", day);
            jdbcTemplate.update("""
                INSERT INTO working_hours (id, employee_id, day_of_week, is_working, start_time, end_time, break_start, break_end)
                VALUES (?, ?, ?, TRUE, '09:00', '18:00', '13:00', '14:00')
                """, "wh-david-" + day, "emp-david", day);
        }

        upsertCustomer("cust-amina", "usr-demo-customer-1", "Amina Hassan",
            "+254700000020", "amina@example.com", "emp-grace");
        upsertCustomer("cust-brian", "usr-demo-customer-2", "Brian Otieno",
            "+254700000021", "brian.customer@example.com", "emp-david");

        seedAppointments();
    }

    private void upsertUser(String id, String name, String email, String phone,
                            String passwordHash, String role) {
        jdbcTemplate.update("""
            INSERT INTO users (id, full_name, email, phone, password_hash, role, avatar_url, active, created_at)
            VALUES (?, ?, ?, ?, ?, ?, '/images/user/user-01.jpg', TRUE, CURRENT_TIMESTAMP)
            ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name,
                phone = EXCLUDED.phone, password_hash = EXCLUDED.password_hash,
                role = EXCLUDED.role, active = TRUE
            """, id, name, email.toLowerCase(), phone, passwordHash, role);
    }

    private void upsertService(String id, String name, String description, String categoryId,
                               String price, int duration, String imageUrl) {
        jdbcTemplate.update("""
            INSERT INTO services (id, name, description, category_id, price_kes, duration_minutes, image_url, active)
            VALUES (?, ?, ?, ?, ?::NUMERIC, ?, ?, TRUE)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name,
                description = EXCLUDED.description, category_id = EXCLUDED.category_id,
                price_kes = EXCLUDED.price_kes, duration_minutes = EXCLUDED.duration_minutes,
                image_url = EXCLUDED.image_url, active = TRUE
            """, id, name, description, categoryId, new BigDecimal(price), duration, imageUrl);
    }

    private void upsertEmployee(String id, String userId, String name, String email,
                                String phone, String specialization, String bio) {
        jdbcTemplate.update("""
            INSERT INTO employees (id, user_id, full_name, email, phone, specialization, bio, avatar_url, active)
            VALUES (?, ?, ?, ?, ?, ?, ?, '/images/user/user-01.jpg', TRUE)
            ON CONFLICT (id) DO UPDATE SET user_id = EXCLUDED.user_id,
                full_name = EXCLUDED.full_name, email = EXCLUDED.email, phone = EXCLUDED.phone,
                specialization = EXCLUDED.specialization, bio = EXCLUDED.bio, active = TRUE
            """, id, userId, name, email, phone, specialization, bio);
    }

    private void upsertCustomer(String id, String userId, String name, String phone,
                                String email, String preferredEmployeeId) {
        jdbcTemplate.update("""
            INSERT INTO customers (id, user_id, full_name, phone, email, avatar_url,
                registration_date, preferred_employee_id, preferences, internal_notes, is_walk_in_only)
            VALUES (?, ?, ?, ?, ?, '/images/user/user-12.jpg', CURRENT_DATE, ?, '',
                'Demo customer created explicitly for development preview.', FALSE)
            ON CONFLICT (id) DO UPDATE SET user_id = EXCLUDED.user_id,
                full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, email = EXCLUDED.email,
                preferred_employee_id = EXCLUDED.preferred_employee_id
            """, id, userId, name, phone, email, preferredEmployeeId);
    }

    private void seedAppointments() {
        LocalDate today = LocalDate.now(ZoneOffset.UTC);
        seedAppointment("apt-demo-1", "SF-DEMO-1", "cust-amina", "emp-grace", "svc-cut",
            today.plusDays(1), "09:30", "10:15", "CONFIRMED", new BigDecimal("1800"));
        seedAppointment("apt-demo-2", "SF-DEMO-2", "cust-brian", "emp-david", "svc-manicure",
            today.plusDays(2), "11:00", "12:00", "PENDING", new BigDecimal("2200"));
        seedAppointment("apt-demo-3", "SF-DEMO-3", "cust-amina", "emp-grace", "svc-colour",
            today.minusDays(3), "10:00", "11:30", "COMPLETED", new BigDecimal("4500"));
        seedAppointment("apt-demo-4", "SF-DEMO-4", "cust-brian", "emp-david", "svc-facial",
            today.minusDays(1), "14:00", "15:00", "COMPLETED", new BigDecimal("3500"));
        seedAppointment("apt-demo-5", "SF-DEMO-5", "cust-amina", "emp-david", "svc-pedicure",
            today.plusDays(4), "15:30", "16:45", "CONFIRMED", new BigDecimal("2800"));

        jdbcTemplate.update("""
            INSERT INTO payments (id, appointment_id, amount_kes, method, reference,
                paid_at, recorded_by_user_id, notes, is_refunded)
            VALUES
                ('pay-demo-1', 'apt-demo-3', 4500, 'MPESA', 'DEMO-MPESA-1', CURRENT_TIMESTAMP,
                    'usr-demo-admin', 'Demo completed appointment payment.', FALSE),
                ('pay-demo-2', 'apt-demo-4', 3500, 'CASH', 'DEMO-CASH-1', CURRENT_TIMESTAMP,
                    'usr-demo-admin', 'Demo completed appointment payment.', FALSE)
            ON CONFLICT (id) DO UPDATE SET amount_kes = EXCLUDED.amount_kes,
                method = EXCLUDED.method, reference = EXCLUDED.reference,
                recorded_by_user_id = EXCLUDED.recorded_by_user_id,
                notes = EXCLUDED.notes, is_refunded = EXCLUDED.is_refunded
            """);
    }

    private void seedAppointment(String id, String reference, String customerId,
                                 String employeeId, String serviceId, LocalDate date,
                                 String startTime, String endTime, String status,
                                 BigDecimal price) {
        jdbcTemplate.update("""
            INSERT INTO appointments (id, booking_reference, customer_id, employee_id, service_id,
                appointment_date, start_time, end_time, status, is_walk_in, notes,
                cancellation_reason, price_snapshot_kes, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?::TIME, ?::TIME, ?, FALSE, 'Explicit demo seed data.',
                NULL, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            ON CONFLICT (id) DO UPDATE SET customer_id = EXCLUDED.customer_id,
                employee_id = EXCLUDED.employee_id, service_id = EXCLUDED.service_id,
                appointment_date = EXCLUDED.appointment_date, start_time = EXCLUDED.start_time,
                end_time = EXCLUDED.end_time, status = EXCLUDED.status,
                price_snapshot_kes = EXCLUDED.price_snapshot_kes, updated_at = CURRENT_TIMESTAMP
            """, id, reference, customerId, employeeId, serviceId, Date.valueOf(date),
            startTime, endTime, status, price);
    }
}
