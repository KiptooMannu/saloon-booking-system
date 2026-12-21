package com.salonflow.service;

import com.salonflow.dto.ApiDtos.*;
import com.salonflow.entity.*;
import com.salonflow.repository.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final AppointmentRepository appointmentRepository;
    private final PaymentRepository paymentRepository;
    private final EmployeeRepository employeeRepository;
    private final ServiceRepository serviceRepository;

    public ReportService(
        AppointmentRepository appointmentRepository,
        PaymentRepository paymentRepository,
        EmployeeRepository employeeRepository,
        ServiceRepository serviceRepository
    ) {
        this.appointmentRepository = appointmentRepository;
        this.paymentRepository = paymentRepository;
        this.employeeRepository = employeeRepository;
        this.serviceRepository = serviceRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummaryDto getDashboardSummary() {
        List<AppointmentEntity> appointments = appointmentRepository.findAll();
        List<PaymentEntity> payments = paymentRepository.findAll();
        List<ServiceEntity> services = serviceRepository.findAll();
        long activeEmployees = employeeRepository.findByActiveTrueOrderByFullNameAsc().size();

        LocalDate today = LocalDate.now();
        long totalAppointments = appointments.size();
        long todaysAppointments = appointments.stream()
            .filter(a -> today.equals(a.getAppointmentDate())
                && a.getStatus() != AppointmentStatus.CANCELLED
                && a.getStatus() != AppointmentStatus.REJECTED)
            .count();
        long pendingBookings = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.PENDING)
            .count();
        long completedAppointments = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.COMPLETED)
            .count();

        Map<String, BigDecimal> paidByAppointment = computePaidByAppointment(payments);
        BigDecimal recordedRevenue = payments.stream()
            .filter(p -> !p.isRefunded())
            .map(PaymentEntity::getAmountKes)
            .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal unpaidBalances = computeUnpaidBalances(appointments, paidByAppointment);

        return new DashboardSummaryDto(
            totalAppointments,
            todaysAppointments,
            pendingBookings,
            completedAppointments,
            recordedRevenue,
            unpaidBalances,
            activeEmployees,
            computePopularServices(appointments, services, paidByAppointment),
            computeRealMonthlyTrend(appointments, payments)
        );
    }

    @Transactional(readOnly = true)
    public ReportSummaryDto getReportSummary() {
        List<AppointmentEntity> appointments = appointmentRepository.findAll();
        List<PaymentEntity> payments = paymentRepository.findAll();
        List<ServiceEntity> services = serviceRepository.findAll();

        Map<String, BigDecimal> paidByAppointment = computePaidByAppointment(payments);
        BigDecimal totalRevenue = payments.stream()
            .filter(p -> !p.isRefunded())
            .map(PaymentEntity::getAmountKes)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal refundedRevenue = payments.stream()
            .filter(PaymentEntity::isRefunded)
            .map(PaymentEntity::getAmountKes)
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal pendingRevenue = computeUnpaidBalances(appointments, paidByAppointment);

        long totalBookings = appointments.size();
        long completedBookings = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.COMPLETED)
            .count();
        long cancelledOrRejected = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.CANCELLED || a.getStatus() == AppointmentStatus.REJECTED)
            .count();
        long noShows = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.NO_SHOW)
            .count();
        long activeFulfilled = appointments.stream()
            .filter(a -> a.getStatus() == AppointmentStatus.CONFIRMED
                || a.getStatus() == AppointmentStatus.IN_PROGRESS
                || a.getStatus() == AppointmentStatus.COMPLETED)
            .count();

        int conversionRate = totalBookings > 0
            ? (int) Math.round((activeFulfilled * 100.0) / totalBookings)
            : 0;

        return new ReportSummaryDto(
            totalRevenue,
            pendingRevenue,
            refundedRevenue,
            totalBookings,
            completedBookings,
            cancelledOrRejected,
            noShows,
            conversionRate,
            computePopularServices(appointments, services, paidByAppointment),
            computeRealMonthlyTrend(appointments, payments)
        );
    }

    private Map<String, BigDecimal> computePaidByAppointment(List<PaymentEntity> payments) {
        return payments.stream()
            .filter(p -> !p.isRefunded())
            .collect(Collectors.groupingBy(
                p -> p.getAppointment().getId(),
                Collectors.reducing(BigDecimal.ZERO, PaymentEntity::getAmountKes, BigDecimal::add)
            ));
    }

    private BigDecimal computeUnpaidBalances(
        List<AppointmentEntity> appointments,
        Map<String, BigDecimal> paidByAppointment
    ) {
        return appointments.stream()
            .filter(a -> a.getStatus() != AppointmentStatus.CANCELLED && a.getStatus() != AppointmentStatus.REJECTED)
            .map(a -> a.getPriceSnapshotKes()
                .subtract(paidByAppointment.getOrDefault(a.getId(), BigDecimal.ZERO))
                .max(BigDecimal.ZERO))
            .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    private List<PopularServiceStatDto> computePopularServices(
        List<AppointmentEntity> appointments,
        List<ServiceEntity> services,
        Map<String, BigDecimal> paidByAppointment
    ) {
        List<AppointmentEntity> valid = appointments.stream()
            .filter(a -> a.getStatus() != AppointmentStatus.CANCELLED && a.getStatus() != AppointmentStatus.REJECTED)
            .toList();
        long denom = Math.max(1L, valid.size());

        return services.stream()
            .map(srv -> {
                List<AppointmentEntity> matches = valid.stream()
                    .filter(a -> a.getService().getId().equals(srv.getId()))
                    .toList();
                long count = matches.size();
                int pct = valid.isEmpty() ? 0 : (int) Math.round((count * 100.0) / denom);
                BigDecimal revenue = matches.stream()
                    .map(a -> paidByAppointment.getOrDefault(a.getId(), BigDecimal.ZERO))
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
                return new PopularServiceStatDto(srv.getId(), srv.getName(), count, pct, revenue);
            })
            .sorted(Comparator.comparingLong(PopularServiceStatDto::bookingsCount).reversed())
            .toList();
    }

    /**
     * Real 6-month trailing trend strictly aggregated from PostgreSQL rows.
     * No hardcoded baseline numbers.
     */
    private List<MonthlyRevenuePointDto> computeRealMonthlyTrend(
        List<AppointmentEntity> appointments,
        List<PaymentEntity> payments
    ) {
        YearMonth current = YearMonth.now();
        List<YearMonth> months = new ArrayList<>();
        for (int i = 5; i >= 0; i--) {
            months.add(current.minusMonths(i));
        }

        Map<YearMonth, BigDecimal> revenueByMonth = new HashMap<>();
        for (PaymentEntity p : payments) {
            if (p.isRefunded()) continue;
            YearMonth ym = YearMonth.from(p.getPaidAt().atZone(ZoneOffset.UTC));
            revenueByMonth.merge(ym, p.getAmountKes(), BigDecimal::add);
        }

        Map<YearMonth, Long> bookingsByMonth = appointments.stream()
            .collect(Collectors.groupingBy(
                a -> YearMonth.from(a.getAppointmentDate()),
                Collectors.counting()
            ));

        return months.stream()
            .map(ym -> {
                String label = ym.getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH)
                    + " " + String.valueOf(ym.getYear()).substring(2);
                BigDecimal rev = revenueByMonth.getOrDefault(ym, BigDecimal.ZERO)
                    .setScale(0, RoundingMode.HALF_UP);
                long count = bookingsByMonth.getOrDefault(ym, 0L);
                return new MonthlyRevenuePointDto(label, rev, count);
            })
            .toList();
    }
}
