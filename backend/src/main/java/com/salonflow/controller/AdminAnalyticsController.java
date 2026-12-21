package com.salonflow.controller;

import com.salonflow.dto.ApiDtos.AuditLogEntryDto;
import com.salonflow.dto.ApiDtos.DashboardSummaryDto;
import com.salonflow.dto.ApiDtos.ReportSummaryDto;
import com.salonflow.service.NotificationService;
import com.salonflow.service.ReportService;
import java.util.List;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminAnalyticsController {

    private final ReportService reportService;
    private final NotificationService notificationService;

    public AdminAnalyticsController(
        ReportService reportService,
        NotificationService notificationService
    ) {
        this.reportService = reportService;
        this.notificationService = notificationService;
    }

    @GetMapping("/dashboard")
    public DashboardSummaryDto getDashboard() {
        return reportService.getDashboardSummary();
    }

    @GetMapping("/reports")
    public ReportSummaryDto getReports() {
        return reportService.getReportSummary();
    }

    @GetMapping("/audit-logs")
    public List<AuditLogEntryDto> getAuditLogs() {
        return notificationService.getAuditLogs();
    }
}
