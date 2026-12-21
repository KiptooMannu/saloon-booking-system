import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { getAllowedNextStatuses } from '../../../core/domain/appointment-workflow.engine';
import { getTodayIsoDate } from '../../../core/domain/availability.engine';
import { Appointment, AppointmentStatus } from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import {
  formatDuration,
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';

@Component({
  selector: 'app-employee-schedule',
  imports: [
    CommonModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-page-breadcrumb pageTitle="My Schedule" />

    @if (noticeMsg()) {
      <div class="mb-5">
        <app-alert variant="success" title="Updated" [message]="noticeMsg()" />
      </div>
    }
    @if (errorMsg()) {
      <div class="mb-5">
        <app-alert variant="error" title="Error" [message]="errorMsg()" />
      </div>
    }

    <div class="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Today's Appointments</p>
        <p class="mt-1.5 text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{{ todayCount() }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">This Week (7 Days)</p>
        <p class="mt-1.5 text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{{ weekAppointments().length }}</p>
      </div>
      <div class="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-xs text-gray-500 dark:text-gray-400">Specialization</p>
        <p class="mt-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400">
          {{ employeeProfile()?.specialization || 'Service Provider' }}
        </p>
      </div>
    </div>

    <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
        <div>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Assigned Schedule</h2>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            View assigned bookings and mark services In Progress or Completed.
          </p>
        </div>

        <div class="inline-flex rounded-lg border border-gray-200 p-0.5 dark:border-gray-800">
          <button
            type="button"
            (click)="viewScope.set('TODAY')"
            class="rounded-md px-3 py-1.5 text-xs font-medium"
            [ngClass]="viewScope() === 'TODAY' ? 'bg-brand-500 text-white' : 'text-gray-600 dark:text-gray-300'"
          >
            Today
          </button>
          <button
            type="button"
            (click)="viewScope.set('WEEK')"
            class="rounded-md px-3 py-1.5 text-xs font-medium"
            [ngClass]="viewScope() === 'WEEK' ? 'bg-brand-500 text-white' : 'text-gray-600 dark:text-gray-300'"
          >
            7-Day Schedule
          </button>
        </div>
      </div>

      <div class="mt-5 space-y-3">
        @for (apt of displayedAppointments(); track apt.id) {
          <div class="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 p-4 sm:flex-row sm:items-center dark:border-gray-800">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-semibold text-brand-600 dark:text-brand-400">{{ apt.bookingReference }}</span>
                <app-badge [color]="getStatusColor(apt.status)" size="sm">
                  {{ getStatusLabel(apt.status) }}
                </app-badge>
                @if (apt.isWalkIn) {
                  <app-badge color="info" size="sm">Walk-in</app-badge>
                }
              </div>
              <h3 class="mt-1.5 text-base font-semibold text-gray-900 dark:text-white">
                {{ getServiceName(apt.serviceId) }}
              </h3>
              <p class="text-xs text-gray-600 dark:text-gray-300">
                {{ apt.date }} · {{ apt.startTime }} - {{ apt.endTime }} ({{ formatDuration(getServiceDuration(apt.serviceId)) }})
              </p>
              <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Customer: <span class="font-medium text-gray-800 dark:text-white/90">{{ getCustomerName(apt.customerId) }}</span>
                @if (apt.notes) {
                  <span> · Note: {{ apt.notes }}</span>
                }
              </p>
            </div>

            <div class="flex flex-wrap gap-2">
              @for (nextStatus of allowedActions(apt.status); track nextStatus) {
                <button
                  app-button
                  size="sm"
                  type="button"
                  (click)="updateStatus(apt, nextStatus)"
                >
                  {{ nextStatus === 'IN_PROGRESS' ? 'Start Service' : 'Mark Completed' }}
                </button>
              }
            </div>
          </div>
        } @empty {
          <div class="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
            No assigned appointments for this period.
          </div>
        }
      </div>
    </div>
  `,
})
export class EmployeeScheduleComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly authService = inject(AuthService);
  private readonly appointmentService = inject(AppointmentService);

  readonly viewScope = signal<'TODAY' | 'WEEK'>('WEEK');
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly employeeProfile = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return null;
    return this.store.employees().find((e) => e.userId === user.id) ?? null;
  });

  readonly assignedAppointments = computed(() => {
    const emp = this.employeeProfile();
    if (!emp) return [];
    return this.store
      .appointments()
      .filter(
        (a) =>
          a.employeeId === emp.id &&
          a.status !== 'CANCELLED' &&
          a.status !== 'REJECTED',
      )
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  });

  readonly todayStr = getTodayIsoDate();

  readonly todayCount = computed(
    () => this.assignedAppointments().filter((a) => a.date === this.todayStr).length,
  );

  readonly weekAppointments = computed(() => {
    const end = new Date();
    end.setDate(end.getDate() + 7);
    const endStr = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
    return this.assignedAppointments().filter(
      (a) => a.date >= this.todayStr && a.date <= endStr,
    );
  });

  readonly displayedAppointments = computed(() => {
    if (this.viewScope() === 'TODAY') {
      return this.assignedAppointments().filter((a) => a.date === this.todayStr);
    }
    return this.weekAppointments();
  });

  readonly formatDuration = formatDuration;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;

  allowedActions(status: AppointmentStatus): AppointmentStatus[] {
    return getAllowedNextStatuses(status, 'EMPLOYEE');
  }

  updateStatus(apt: Appointment, nextStatus: AppointmentStatus): void {
    this.errorMsg.set('');
    this.appointmentService.updateAppointmentStatus(apt.id, nextStatus).subscribe({
      next: () =>
        this.noticeMsg.set(
          `${apt.bookingReference} updated to ${getAppointmentStatusLabel(nextStatus)}.`,
        ),
      error: (err: Error) => this.errorMsg.set(err.message),
    });
  }

  getServiceName(serviceId: string): string {
    return this.store.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getServiceDuration(serviceId: string): number {
    return this.store.services().find((s) => s.id === serviceId)?.durationMinutes ?? 30;
  }

  getCustomerName(customerId: string): string {
    return this.store.customers().find((c) => c.id === customerId)?.fullName ?? 'Client';
  }
}
