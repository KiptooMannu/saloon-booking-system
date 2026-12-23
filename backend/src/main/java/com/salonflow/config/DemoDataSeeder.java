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
        upsertUser("usr-demo-employee-3", "Maya Njeri", "maya@salonflow.app",
            "+254700000012", demoPassword, "EMPLOYEE");
        upsertUser("usr-demo-customer-1", "Amina Hassan", "amina@example.com",
            "+254700000020", demoPassword, "CUSTOMER");
        upsertUser("usr-demo-customer-2", "Brian Otieno", "brian.customer@example.com",
            "+254700000021", demoPassword, "CUSTOMER");

        jdbcTemplate.update("""
            INSERT INTO categories (id, name, description, sort_order)
            VALUES
                ('cat-hair', 'Hair Services', 'Cuts, styling, colour and treatments.', 1),
                ('cat-nails', 'Nail Services', 'Manicure, pedicure and nail art.', 2),
                ('cat-beauty', 'Beauty & Spa', 'Facials, makeup and spa treatments.', 3),
                ('cat-barber', 'Barber Services', 'Men''s cuts, grooming and beard care.', 4),
                ('cat-tattoo', 'Tattoo Studio', 'Custom tattoos, cover-ups and specialist tattoo styles.', 5),
                ('cat-piercing', 'Piercing Services', 'Professional body and ear piercing services.', 6)
            ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name,
                description = EXCLUDED.description, sort_order = EXCLUDED.sort_order
            """);

        upsertService("svc-cut", "Signature Haircut", "Consultation, wash and precision cut.", "cat-hair", "1800", 45, "/images/services/photos/haircut.jpg");
        upsertService("svc-colour", "Hair Colour & Finish", "Full colour service with wash and finish.", "cat-hair", "4500", 90, "/images/services/photos/hair-salon.jpg");
        upsertService("svc-blowout", "Professional Blowout", "Wash, blow-dry and polished styling.", "cat-hair", "2400", 60, "/images/services/photos/pexels-3992874.jpg");
        upsertService("svc-silk-press", "Silk Press", "Smooth press and finish for natural or relaxed hair.", "cat-hair", "3200", 75, "/images/services/photos/hair-silk-press.jpg");
        upsertService("svc-braids", "Protective Braids", "Cornrows or box braids tailored to your style.", "cat-hair", "5500", 180, "/images/services/photos/hair-braids.jpg");
        upsertService("svc-locs", "Loc Styling & Retwist", "Loc maintenance, retwist and styling.", "cat-hair", "3800", 120, "/images/services/photos/hair-locs.jpg");
        upsertService("svc-weave", "Weave & Wig Install", "Preparation, install and finishing.", "cat-hair", "6500", 150, "/images/services/photos/hair-salon.jpg");
        upsertService("svc-deep-condition", "Deep Conditioning Treatment", "Moisture and repair treatment with scalp massage.", "cat-hair", "2500", 60, "/images/services/photos/pexels-3993449.jpg");

        upsertService("svc-manicure", "Luxury Manicure", "Nail shaping, cuticle care and polish.", "cat-nails", "2200", 60, "/images/services/photos/pexels-3997386.jpg");
        upsertService("svc-pedicure", "Spa Pedicure", "Exfoliation, massage and polish.", "cat-nails", "2800", 75, "/images/services/photos/nails-spa-pedicure.jpg");
        upsertService("svc-gel-mani", "Gel Manicure", "Shaping, gel overlays and cure finish.", "cat-nails", "3000", 75, "/images/services/photos/nails-manicure-art.jpg");
        upsertService("svc-acrylic", "Acrylic Extensions", "Full-set acrylic extensions and finish.", "cat-nails", "4500", 120, "/images/services/photos/pexels-3997391.jpg");
        upsertService("svc-nail-art", "Custom Nail Art", "Hand-painted or embellishment nail design.", "cat-nails", "1800", 45, "/images/services/photos/nails.jpg");
        upsertService("svc-bio-gel", "Builder/Bio Gel Overlay", "Flexible structured gel overlay.", "cat-nails", "3800", 90, "/images/services/photos/pexels-3997379.jpg");

        upsertService("svc-facial", "Glow Facial", "Deep cleanse and hydration facial.", "cat-beauty", "3500", 60, "/images/services/photos/pexels-3997989.jpg");
        upsertService("svc-makeup", "Event Makeup", "Full makeup application for an occasion.", "cat-beauty", "5000", 90, "/images/services/photos/beauty.jpg");
        upsertService("svc-brows", "Brow Shaping", "Mapping, wax and professional brow finish.", "cat-beauty", "1600", 30, "/images/services/photos/beauty-lashes-brows.jpg");
        upsertService("svc-lashes", "Classic Lash Extensions", "Individual classic lash application.", "cat-beauty", "4200", 90, "/images/services/photos/beauty-lashes-brows.jpg");
        upsertService("svc-microblading", "Microblading Consultation & Service", "Brow design, mapping and microblading.", "cat-beauty", "12000", 150, "/images/services/photos/beauty.jpg");
        upsertService("svc-massage", "Relaxation Massage", "Full-body relaxation massage.", "cat-beauty", "4800", 60, "/images/services/photos/pexels-3997992.jpg");
        upsertService("svc-wax", "Full Leg Wax", "Professional strip wax hair removal.", "cat-beauty", "3000", 45, "/images/services/photos/pexels-3997985.jpg");

        upsertService("svc-barber-cut", "Classic Barber Cut", "Consultation, precision cut and finish.", "cat-barber", "1500", 45, "/images/services/photos/pexels-1813346.jpg");
        upsertService("svc-fade", "Skin Fade", "Close fade, blend and finish.", "cat-barber", "1800", 45, "/images/services/photos/haircut.jpg");
        upsertService("svc-beard", "Beard Sculpt & Trim", "Beard shaping, line-up and conditioning.", "cat-barber", "1200", 30, "/images/services/photos/barber.jpg");
        upsertService("svc-hot-towel", "Hot Towel Shave", "Traditional shave with hot towels.", "cat-barber", "2200", 45, "/images/services/photos/spa.jpg");

        upsertService("svc-tattoo-fine-line", "Fine-Line Tattoo", "Delicate single-line or fine-detail custom tattoo.", "cat-tattoo", "6000", 90, "/images/services/photos/tattoo.jpg");
        upsertService("svc-tattoo-minimal", "Minimalist Tattoo", "Small clean symbol or minimalist custom design.", "cat-tattoo", "4500", 60, "/images/services/photos/tattoo-minimalist.jpg");
        upsertService("svc-tattoo-lettering", "Lettering Tattoo", "Custom script, word and calligraphy tattoo.", "cat-tattoo", "5500", 75, "/images/services/photos/tattoo-lettering.jpg");
        upsertService("svc-tattoo-blackwork", "Blackwork Tattoo", "Bold linework, geometric and solid-black work.", "cat-tattoo", "9000", 120, "/images/services/photos/tattoo-4.jpg");
        upsertService("svc-tattoo-traditional", "Traditional Tattoo", "Bold traditional Americana or tribal-inspired design.", "cat-tattoo", "8500", 120, "/images/services/photos/tattoo-traditional.jpg");
        upsertService("svc-tattoo-realism", "Realism Tattoo", "Portrait, wildlife or detailed realism work.", "cat-tattoo", "18000", 240, "/images/services/photos/tattoo-realism.jpg");
        upsertService("svc-tattoo-watercolor", "Watercolor Tattoo", "Soft color, brushstroke and splash-style tattoo.", "cat-tattoo", "12000", 180, "/images/services/photos/tattoo-watercolor.jpg");
        upsertService("svc-tattoo-ornamental", "Ornamental Tattoo", "Mandala, lace and decorative pattern work.", "cat-tattoo", "10000", 150, "/images/services/photos/pexels-4123895.jpg");
        upsertService("svc-tattoo-dotwork", "Dotwork Tattoo", "Pointillism and stippled texture artwork.", "cat-tattoo", "9500", 150, "/images/services/photos/tattoo-dotwork.jpg");
        upsertService("svc-tattoo-japanese", "Japanese Tattoo", "Irezumi-inspired motifs and compositions.", "cat-tattoo", "22000", 300, "/images/services/photos/tattoo-1.jpg");
        upsertService("svc-tattoo-coverup", "Tattoo Cover-Up Consultation", "Assessment and custom cover-up design.", "cat-tattoo", "1500", 45, "/images/services/photos/pexels-4123823.jpg");
        upsertService("svc-tattoo-touchup", "Existing Tattoo Touch-Up", "Refresh, recolor and sharpen an existing tattoo.", "cat-tattoo", "5000", 90, "/images/services/photos/tattoo-touchup.jpg");

        upsertService("svc-piercing-ear", "Ear Piercing", "Professional standard ear piercing.", "cat-piercing", "2000", 30, "/images/services/photos/piercing-ear.jpg");
        upsertService("svc-piercing-cartilage", "Cartilage Piercing", "Helix or cartilage piercing with aftercare guidance.", "cat-piercing", "3000", 45, "/images/services/photos/piercing-cartilage.jpg");
        upsertService("svc-piercing-facial", "Facial Piercing", "Nose, eyebrow or lip piercing consultation.", "cat-piercing", "3500", 45, "/images/services/photos/beauty.jpg");

        upsertEmployee("emp-grace", "usr-demo-employee-1", "Grace Wanjiku",
            "grace@salonflow.app", "+254700000010", "Hair Stylist",
            "Haircuts, styling and colour specialist.");
        upsertEmployee("emp-david", "usr-demo-employee-2", "David Mwangi",
            "david@salonflow.app", "+254700000011", "Nail & Beauty Specialist",
            "Nails, facials and beauty services.");
        upsertEmployee("emp-maya", "usr-demo-employee-3", "Maya Njeri",
            "maya@salonflow.app", "+254700000012", "Tattoo & Piercing Artist",
            "Custom tattoo styles, cover-ups and professional piercings.");

        jdbcTemplate.update("DELETE FROM employee_services WHERE employee_id IN ('emp-grace', 'emp-david', 'emp-maya')");
        jdbcTemplate.update("""
            INSERT INTO employee_services (employee_id, service_id)
            SELECT 'emp-grace', id FROM services WHERE category_id IN ('cat-hair')
            UNION ALL
            SELECT 'emp-david', id FROM services WHERE category_id IN ('cat-nails', 'cat-beauty', 'cat-barber')
            UNION ALL
            SELECT 'emp-maya', id FROM services WHERE category_id IN ('cat-tattoo', 'cat-piercing')
            ON CONFLICT DO NOTHING
            """);

        jdbcTemplate.update("DELETE FROM working_hours WHERE employee_id IN ('emp-grace', 'emp-david', 'emp-maya')");
        for (int day = 1; day <= 6; day++) {
            jdbcTemplate.update("""
                INSERT INTO working_hours (id, employee_id, day_of_week, is_working, start_time, end_time, break_start, break_end)
                VALUES (?, ?, ?, TRUE, '08:30', '18:30', '13:00', '14:00')
                """, "wh-grace-" + day, "emp-grace", day);
            jdbcTemplate.update("""
                INSERT INTO working_hours (id, employee_id, day_of_week, is_working, start_time, end_time, break_start, break_end)
                VALUES (?, ?, ?, TRUE, '09:00', '18:00', '13:00', '14:00')
                """, "wh-david-" + day, "emp-david", day);
            jdbcTemplate.update("""
                INSERT INTO working_hours (id, employee_id, day_of_week, is_working, start_time, end_time, break_start, break_end)
                VALUES (?, ?, ?, TRUE, '10:00', '19:00', '14:00', '15:00')
                """, "wh-maya-" + day, "emp-maya", day);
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
            VALUES (?, ?, ?, ?, ?, ?, '', TRUE, CURRENT_TIMESTAMP)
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
            VALUES (?, ?, ?, ?, ?, ?, ?, '', TRUE)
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
                    (SELECT id FROM users WHERE email = 'admin@salonflow.app'),
                    'Demo completed appointment payment.', FALSE),
                ('pay-demo-2', 'apt-demo-4', 3500, 'CASH', 'DEMO-CASH-1', CURRENT_TIMESTAMP,
                    (SELECT id FROM users WHERE email = 'admin@salonflow.app'),
                    'Demo completed appointment payment.', FALSE)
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
