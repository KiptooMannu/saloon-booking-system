import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { computeAppointmentPaymentSummary } from '../../../core/domain/payment-ledger.engine';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { getAvatarTone, getInitials, resolveAssetUrl } from '../../../core/utils/asset-url.utils';
import { formatKes } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-admin-customers',
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    InputDirective,
  ],
  template: `
    <app-page-breadcrumb pageTitle="Customer Management (CRM)" />

    <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-gray-100 pb-4 dark:border-gray-800">
        <div>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            Customer Directory ({{ filteredCustomers().length }})
          </h2>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            Track appointment history, preferred stylists, total spending, and internal CRM notes.
          </p>
        </div>

        <input
          app-input
          type="text"
          [ngModel]="searchTerm()"
          (ngModelChange)="searchTerm.set($event)"
          placeholder="Search name, phone, or email..."
          className="w-full sm:w-72"
        />
      </div>

      <div class="mt-4 overflow-x-auto">
        <table class="min-w-full text-start text-sm">
          <thead>
            <tr class="border-b border-gray-200 text-xs uppercase text-gray-400 dark:border-gray-800">
              <th class="py-3 pe-4 text-start font-medium">Customer</th>
              <th class="py-3 pe-4 text-start font-medium">Contact</th>
              <th class="py-3 pe-4 text-start font-medium">Registered</th>
              <th class="py-3 pe-4 text-start font-medium">Preferred Stylist</th>
              <th class="py-3 pe-4 text-end font-medium">Visits</th>
              <th class="py-3 pe-4 text-end font-medium">Total Spent</th>
              <th class="py-3 text-end font-medium">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
            @for (row of filteredCustomers(); track row.customer.id) {
              <tr>
                <td class="py-3.5 pe-4">
                  <div class="flex items-center gap-3">
                    @if (hasCustomerAvatar(row.customer.id, row.customer.avatarUrl)) {
                      <img
                        [src]="resolveAssetUrl(row.customer.avatarUrl)"
                        [alt]="row.customer.fullName"
                        loading="lazy"
                        (error)="onAvatarError(row.customer.id)"
                        class="size-9 shrink-0 rounded-full object-cover border border-gray-200 dark:border-gray-700"
                      />
                    } @else {
                      <span
                        class="flex size-9 shrink-0 items-center justify-center rounded-full border border-gray-200 text-xs font-bold dark:border-gray-700"
                        [ngClass]="getAvatarTone(row.customer.fullName)"
                      >
                        {{ getInitials(row.customer.fullName) }}
                      </span>
                    }
                    <div>
                      <p class="font-medium text-gray-900 dark:text-white">{{ row.customer.fullName }}</p>
                      @if (row.customer.isWalkInOnly) {
                        <app-badge color="gray" size="sm">Walk-in</app-badge>
                      }
                    </div>
                  </div>
                </td>
                <td class="py-3.5 pe-4 text-xs text-gray-600 dark:text-gray-300">
                  <p>{{ row.customer.phone }}</p>
                  <p class="text-gray-400">{{ row.customer.email }}</p>
                </td>
                <td class="py-3.5 pe-4 text-xs text-gray-600 dark:text-gray-300">
                  {{ row.customer.registrationDate }}
                </td>
                <td class="py-3.5 pe-4 text-gray-700 dark:text-gray-200">
                  {{ row.preferredEmployeeName }}
                </td>
                <td class="py-3.5 pe-4 text-end font-medium text-gray-900 dark:text-white tabular-nums">
                  {{ row.visitsCount }}
                </td>
                <td class="py-3.5 pe-4 text-end font-semibold text-gray-900 dark:text-white tabular-nums">
                  {{ formatKes(row.totalSpentKes) }}
                </td>
                <td class="py-3.5 text-end">
                  <a
                    [routerLink]="['/admin/customers', row.customer.id]"
                    class="text-xs font-semibold text-brand-600 hover:underline dark:text-brand-400"
                  >
                    View Profile
                  </a>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="7" class="py-10 text-center text-gray-500 dark:text-gray-400">
                  No customers match your search.
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminCustomersComponent {
  private readonly store = inject(SalonFlowStoreService);
  readonly searchTerm = signal<string>('');
  readonly formatKes = formatKes;
  readonly getInitials = getInitials;
  readonly getAvatarTone = getAvatarTone;
  readonly resolveAssetUrl = resolveAssetUrl;
  readonly failedAvatarIds = signal<Set<string>>(new Set());

  hasCustomerAvatar(id: string, url?: string | null): boolean {
    return Boolean((url ?? '').trim()) && !this.failedAvatarIds().has(id);
  }

  onAvatarError(id: string): void {
    this.failedAvatarIds.update((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  readonly rows = computed(() => {
    const customers = this.store.customers();
    const appointments = this.store.appointments();
    const payments = this.store.payments();
    const employees = this.store.employees();

    return customers.map((customer) => {
      const custApts = appointments.filter((a) => a.customerId === customer.id);
      const totalSpentKes = custApts.reduce(
        (sum, a) => sum + computeAppointmentPaymentSummary(a, payments).paidAmountKes,
        0,
      );
      const preferredEmployeeName =
        employees.find((e) => e.id === customer.preferredEmployeeId)?.fullName ?? 'Any available';

      return {
        customer,
        visitsCount: custApts.length,
        totalSpentKes,
        preferredEmployeeName,
      };
    });
  });

  readonly filteredCustomers = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.rows();
    return this.rows().filter(
      (r) =>
        r.customer.fullName.toLowerCase().includes(q) ||
        (r.customer.email?.toLowerCase().includes(q) ?? false) ||
        r.customer.phone.toLowerCase().includes(q),
    );
  });
}
