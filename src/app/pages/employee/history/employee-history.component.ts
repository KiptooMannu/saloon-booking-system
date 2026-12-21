import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import {
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';

@Component({
  selector: 'app-employee-history',
  imports: [CommonModule, PageBreadcrumbComponent, BadgeComponent],
  template: `
    <app-page-breadcrumb pageTitle="Personal Appointment History" />

    <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <h2 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
        Past &amp; Completed Appointments ({{ history().length }})
      </h2>

      <div class="overflow-x-auto">
        <table class="min-w-full text-start text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-400 dark:border-gray-800">
              <th class="py-3 pe-4 text-start font-medium">Reference</th>
              <th class="py-3 pe-4 text-start font-medium">Date &amp; Time</th>
              <th class="py-3 pe-4 text-start font-medium">Service</th>
              <th class="py-3 pe-4 text-start font-medium">Customer</th>
              <th class="py-3 text-start font-medium">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
            @for (apt of history(); track apt.id) {
              <tr>
                <td class="py-3.5 pe-4 font-medium text-gray-900 dark:text-white">{{ apt.bookingReference }}</td>
                <td class="py-3.5 pe-4 text-gray-600 dark:text-gray-300">{{ apt.date }} · {{ apt.startTime }}</td>
                <td class="py-3.5 pe-4 text-gray-800 dark:text-white/90">{{ getServiceName(apt.serviceId) }}</td>
                <td class="py-3.5 pe-4 text-gray-600 dark:text-gray-300">{{ getCustomerName(apt.customerId) }}</td>
                <td class="py-3.5">
                  <app-badge [color]="getStatusColor(apt.status)" size="sm">
                    {{ getStatusLabel(apt.status) }}
                  </app-badge>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="py-8 text-center text-gray-500 dark:text-gray-400">
                  No historical appointments recorded yet.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class EmployeeHistoryComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly authService = inject(AuthService);

  readonly employeeProfile = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return null;
    return this.store.employees().find((e) => e.userId === user.id) ?? null;
  });

  readonly history = computed(() => {
    const emp = this.employeeProfile();
    if (!emp) return [];
    return this.store
      .appointments()
      .filter((a) => a.employeeId === emp.id)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`));
  });

  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;

  getServiceName(serviceId: string): string {
    return this.store.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getCustomerName(customerId: string): string {
    return this.store.customers().find((c) => c.id === customerId)?.fullName ?? 'Client';
  }
}
