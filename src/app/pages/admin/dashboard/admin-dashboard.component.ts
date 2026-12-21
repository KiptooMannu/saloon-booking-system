import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  ApexAxisChartSeries,
  ApexChart,
  ApexDataLabels,
  ApexFill,
  ApexGrid,
  ApexMarkers,
  ApexStroke,
  ApexTooltip,
  ApexXAxis,
  ApexYAxis,
  NgApexchartsModule,
} from 'ng-apexcharts';
import { Subscription } from 'rxjs';
import { Appointment, DashboardSummary } from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ReportService } from '../../../core/services/report.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { ThemeService } from '../../../core/services/theme.service';
import {
  formatKes,
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { areaChartCrosshairs, areaChartTooltip } from '../../../shared/utils/apex-tooltip';

@Component({
  selector: 'app-admin-dashboard',
  imports: [
    CommonModule,
    RouterModule,
    NgApexchartsModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
  ],
  templateUrl: './admin-dashboard.component.html',
})
export class AdminDashboardComponent implements OnInit, OnDestroy {
  private readonly store = inject(SalonFlowStoreService);
  private readonly reportService = inject(ReportService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly themeService = inject(ThemeService);

  private themeSub?: Subscription;
  private dataSub?: Subscription;
  readonly actionMessage = signal<string>('');
  readonly actionError = signal<string>('');

  readonly summary = signal<DashboardSummary>({
    totalAppointments: 0,
    todaysAppointments: 0,
    pendingBookings: 0,
    completedAppointments: 0,
    recordedRevenueKes: 0,
    unpaidBalancesKes: 0,
    activeEmployees: 0,
    popularServices: [],
    monthlyRevenue: [],
  });

  readonly recentBookings = signal<Appointment[]>([]);

  readonly recentBookingsSorted = computed(() =>
    [...this.recentBookings()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 7),
  );

  readonly chartSeries = computed<ApexAxisChartSeries>(() => [
    {
      name: 'Revenue (KES)',
      data: this.summary().monthlyRevenue.map((m) => m.revenueKes),
    },
  ]);

  readonly chartCategories = computed(() =>
    this.summary().monthlyRevenue.map((m) => m.label),
  );

  chartOptions: ApexChart = {
    fontFamily: 'Outfit, sans-serif',
    height: 260,
    type: 'area',
    toolbar: { show: false },
  };

  chartColors: string[] = ['#7A5AF8'];
  chartStroke: ApexStroke = { curve: 'smooth', width: 2.5 };
  chartDataLabels: ApexDataLabels = { enabled: false };
  chartMarkers: ApexMarkers = { size: 4, strokeColors: '#ffffff', strokeWidth: 2 };
  chartFill: ApexFill = {
    type: 'gradient',
    gradient: { opacityFrom: 0.45, opacityTo: 0.02 },
  };
  chartGrid: ApexGrid = {
    borderColor: '#F3F4F6',
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
  };
  chartTooltip: ApexTooltip = {
    enabled: true,
    shared: true,
    custom: areaChartTooltip,
  };
  chartXaxis: ApexXAxis = {
    categories: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
    axisBorder: { show: false },
    axisTicks: { show: false },
    crosshairs: areaChartCrosshairs(false),
    labels: { style: { colors: ['#6B7280'], fontFamily: 'Outfit, sans-serif' } },
  };
  chartYaxis: ApexYAxis = {
    labels: {
      style: { colors: ['#6B7280'], fontFamily: 'Outfit, sans-serif' },
      formatter: (val: number) => `${Math.round(val / 1000)}k`,
    },
  };

  readonly formatKes = formatKes;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;

  ngOnInit(): void {
    this.reportService.getDashboardSummary().subscribe((summary) => this.summary.set(summary));
    this.dataSub = this.appointmentService.getAllAppointments().subscribe((appointments) =>
      this.recentBookings.set(appointments),
    );
    this.themeSub = this.themeService.isDarkMode$.subscribe((isDark) => {
      const labelColor = isDark ? '#98A2B3' : '#667085';
      this.chartGrid = {
        ...this.chartGrid,
        borderColor: isDark ? '#1D2939' : '#F2F4F7',
      };
      this.chartXaxis = {
        ...this.chartXaxis,
        categories: this.chartCategories(),
        crosshairs: areaChartCrosshairs(isDark),
        labels: { style: { colors: [labelColor], fontFamily: 'Outfit, sans-serif' } },
      };
      this.chartYaxis = {
        ...this.chartYaxis,
        labels: {
          style: { colors: [labelColor], fontFamily: 'Outfit, sans-serif' },
          formatter: (val: number) => `${Math.round(val / 1000)}k`,
        },
      };
    });
  }

  ngOnDestroy(): void {
    this.themeSub?.unsubscribe();
    this.dataSub?.unsubscribe();
  }

  getCustomerName(customerId: string): string {
    return this.store.customers().find((c) => c.id === customerId)?.fullName ?? 'Walk-in Guest';
  }

  getServiceName(serviceId: string): string {
    return this.store.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getEmployeeName(employeeId: string): string {
    return this.store.employees().find((e) => e.id === employeeId)?.fullName ?? 'Specialist';
  }

  approveBooking(apt: Appointment): void {
    this.actionError.set('');
    this.appointmentService.updateAppointmentStatus(apt.id, 'CONFIRMED').subscribe({
      next: () => this.actionMessage.set(`Booking ${apt.bookingReference} approved.`),
      error: (err: Error) => this.actionError.set(err.message),
    });
  }

  rejectBooking(apt: Appointment): void {
    this.actionError.set('');
    this.appointmentService
      .updateAppointmentStatus(apt.id, 'REJECTED', 'Slot declined by administrator.')
      .subscribe({
        next: () => this.actionMessage.set(`Booking ${apt.bookingReference} rejected.`),
        error: (err: Error) => this.actionError.set(err.message),
      });
  }
}
