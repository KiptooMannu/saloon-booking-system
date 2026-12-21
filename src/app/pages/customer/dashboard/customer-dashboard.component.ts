import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  Appointment,
  Employee,
  Review,
  SalonService,
} from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { ReviewService } from '../../../core/services/review.service';
import { ServiceCatalogService } from '../../../core/services/service-catalog.service';
import { SettingsService } from '../../../core/services/settings.service';
import {
  formatKes,
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
  getPaymentStatusBadgeColor,
  getPaymentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import {
  CustomerBookingActionsModalComponent,
  CustomerModalMode,
} from '../components/customer-booking-actions-modal.component';

@Component({
  selector: 'app-customer-dashboard',
  imports: [
    CommonModule,
    RouterModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
    CustomerBookingActionsModalComponent,
  ],
  templateUrl: './customer-dashboard.component.html',
})
export class CustomerDashboardComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly catalogService = inject(ServiceCatalogService);
  private readonly employeeService = inject(EmployeeService);
  private readonly reviewService = inject(ReviewService);
  private readonly settingsService = inject(SettingsService);

  readonly user = this.authService.currentUser;
  readonly activeModalMode = signal<CustomerModalMode>(null);
  readonly activeAppointment = signal<Appointment | null>(null);
  readonly feedbackMessage = signal<string>('');
  readonly cancellationCutoffHours = signal<number>(6);

  readonly myAppointments = signal<Appointment[]>([]);
  readonly services = signal<SalonService[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly reviews = signal<Review[]>([]);

  readonly nextAppointment = computed(() => {
    const upcoming = this.myAppointments()
      .filter((a) => a.status === 'CONFIRMED' || a.status === 'PENDING')
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
    return upcoming[0] ?? null;
  });

  readonly stats = computed(() => {
    const list = this.myAppointments();
    const upcomingCount = list.filter(
      (a) => a.status === 'CONFIRMED' || a.status === 'PENDING' || a.status === 'IN_PROGRESS',
    ).length;
    const completedCount = list.filter((a) => a.status === 'COMPLETED').length;
    const totalSpent = list
      .filter((a) => a.status === 'COMPLETED')
      .reduce((sum, a) => sum + Number(a.priceSnapshotKes || 0), 0);
    return { upcomingCount, completedCount, totalSpent };
  });

  readonly formatKes = formatKes;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;
  readonly getPayLabel = getPaymentStatusLabel;
  readonly getPayColor = getPaymentStatusBadgeColor;

  ngOnInit(): void {
    this.loadData();
  }

  private loadData(): void {
    forkJoin({
      appointments: this.appointmentService.getMyAppointments(),
      services: this.catalogService.getServices(false),
      employees: this.employeeService.getEmployees(false),
      reviews: this.reviewService.getReviews(),
      settings: this.settingsService.getSettings(),
    }).subscribe({
      next: ({ appointments, services, employees, reviews, settings }) => {
        this.myAppointments.set(
          [...appointments].sort((a, b) =>
            `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`),
          ),
        );
        this.services.set(services);
        this.employees.set(employees);
        this.reviews.set(reviews);
        this.cancellationCutoffHours.set(settings.cancellationCutoffHours);
      },
      error: () => {},
    });
  }

  getServiceName(serviceId: string): string {
    return this.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getEmployeeName(employeeId: string): string {
    return this.employees().find((e) => e.id === employeeId)?.fullName ?? 'Specialist';
  }

  getPaymentSummary(apt: Appointment) {
    return {
      paymentStatus: apt.status === 'COMPLETED' ? ('PAID' as const) : ('UNPAID' as const),
    };
  }

  canReview(appointmentId: string): boolean {
    const apt = this.myAppointments().find((a) => a.id === appointmentId);
    if (!apt || apt.status !== 'COMPLETED') return false;
    return !this.reviews().some((r) => r.appointmentId === appointmentId);
  }

  openModal(mode: CustomerModalMode, apt: Appointment): void {
    this.feedbackMessage.set('');
    this.activeAppointment.set(apt);
    this.activeModalMode.set(mode);
  }

  closeModal(): void {
    this.activeModalMode.set(null);
    this.activeAppointment.set(null);
  }

  onActionCompleted(msg: string): void {
    this.closeModal();
    this.feedbackMessage.set(msg);
    this.loadData();
  }
}
