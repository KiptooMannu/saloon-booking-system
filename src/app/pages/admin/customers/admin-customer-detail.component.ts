import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { computeAppointmentPaymentSummary } from '../../../core/domain/payment-ledger.engine';
import { Appointment } from '../../../core/models';
import { CustomerService } from '../../../core/services/customer.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { getAvatarTone, getInitials, resolveAssetUrl } from '../../../core/utils/asset-url.utils';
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

@Component({
  selector: 'app-admin-customer-detail',
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    AlertComponent,
  ],
  template: `
    <app-page-breadcrumb pageTitle="Customer Profile" />

    @if (noticeMsg()) {
      <div class="mb-5">
        <app-alert variant="success" title="Saved" [message]="noticeMsg()" />
      </div>
    }
    @if (errorMsg()) {
      <div class="mb-5">
        <app-alert variant="error" title="Error" [message]="errorMsg()" />
      </div>
    }

    @if (customer(); as cust) {
      <div class="mb-4">
        <a routerLink="/admin/customers" class="text-xs font-medium text-brand-600 hover:underline dark:text-brand-400">
          ← Back to Customers
        </a>
      </div>

      <div class="grid grid-cols-12 gap-5 md:gap-6">
        <!-- Customer Summary Card -->
        <div class="col-span-12 rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-4 dark:border-gray-800 dark:bg-white/[0.03]">
          <div class="flex items-center gap-4">
            @if (cust.avatarUrl) {
              <img
                [src]="resolveAssetUrl(cust.avatarUrl, 'images/logo/salonflow-icon.svg')"
                [alt]="cust.fullName"
                class="size-16 rounded-full object-cover border border-gray-200 dark:border-gray-700"
              />
            } @else {
              <span
                class="flex size-16 shrink-0 items-center justify-center rounded-full border border-gray-200 text-lg font-bold dark:border-gray-700"
                [ngClass]="getAvatarTone(cust.fullName)"
              >
                {{ getInitials(cust.fullName) }}
              </span>
            }
            <div>
              <h2 class="text-xl font-bold text-gray-900 dark:text-white">{{ cust.fullName }}</h2>
              <p class="text-xs text-gray-500 dark:text-gray-400">{{ cust.phone }}</p>
              <p class="text-xs text-gray-500 dark:text-gray-400">{{ cust.email }}</p>
            </div>
          </div>

          <dl class="mt-6 grid grid-cols-3 gap-3 border-y border-gray-100 py-4 text-center dark:border-gray-800">
            <div>
              <dt class="text-[11px] text-gray-400">Visits</dt>
              <dd class="mt-1 text-lg font-bold text-gray-900 dark:text-white tabular-nums">{{ appointments().length }}</dd>
            </div>
            <div>
              <dt class="text-[11px] text-gray-400">Total Spent</dt>
              <dd class="mt-1 text-sm font-bold text-gray-900 dark:text-white tabular-nums">{{ formatKes(totalSpentKes()) }}</dd>
            </div>
            <div>
              <dt class="text-[11px] text-gray-400">Avg Rating</dt>
              <dd class="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400">{{ avgRating() }}</dd>
            </div>
          </dl>

          <div class="mt-5 space-y-4">
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Preferred Specialist
              </label>
              <select
                [(ngModel)]="preferredEmployeeId"
                class="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">No preference</option>
                @for (emp of employees(); track emp.id) {
                  <option [value]="emp.id">{{ emp.fullName }}</option>
                }
              </select>
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Recorded Customer Preferences
              </label>
              <textarea
                rows="3"
                [(ngModel)]="preferences"
                class="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
              ></textarea>
            </div>

            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">
                Internal Admin Notes (Staff Only)
              </label>
              <textarea
                rows="3"
                [(ngModel)]="internalNotes"
                class="w-full rounded-lg border border-gray-300 bg-transparent px-3 py-2 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
              ></textarea>
            </div>

            <button app-button type="button" className="w-full" (click)="saveNotes()">
              Save CRM Notes
            </button>
          </div>
        </div>

        <!-- Appointment History & Reviews -->
        <div class="col-span-12 space-y-6 xl:col-span-8">
          <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Appointment History</h3>
            <div class="overflow-x-auto">
              <table class="min-w-full text-start text-sm">
                <thead>
                  <tr class="border-b border-gray-200 text-xs uppercase text-gray-400 dark:border-gray-800">
                    <th class="py-2.5 pe-4 text-start font-medium">Reference</th>
                    <th class="py-2.5 pe-4 text-start font-medium">Date &amp; Time</th>
                    <th class="py-2.5 pe-4 text-start font-medium">Service</th>
                    <th class="py-2.5 pe-4 text-start font-medium">Specialist</th>
                    <th class="py-2.5 pe-4 text-start font-medium">Status</th>
                    <th class="py-2.5 text-start font-medium">Payment</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
                  @for (apt of appointments(); track apt.id) {
                    @let pay = getPaymentSummary(apt);
                    <tr>
                      <td class="py-3 pe-4 font-medium text-gray-900 dark:text-white">{{ apt.bookingReference }}</td>
                      <td class="py-3 pe-4 text-gray-600 dark:text-gray-300">{{ apt.date }} · {{ apt.startTime }}</td>
                      <td class="py-3 pe-4 text-gray-800 dark:text-white/90">{{ getServiceName(apt.serviceId) }}</td>
                      <td class="py-3 pe-4 text-gray-600 dark:text-gray-300">{{ getEmployeeName(apt.employeeId) }}</td>
                      <td class="py-3 pe-4">
                        <app-badge [color]="getStatusColor(apt.status)" size="sm">
                          {{ getStatusLabel(apt.status) }}
                        </app-badge>
                      </td>
                      <td class="py-3">
                        <app-badge [color]="getPayColor(pay.paymentStatus)" size="sm">
                          {{ getPayLabel(pay.paymentStatus) }}
                        </app-badge>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>

          <div class="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Customer Reviews ({{ reviews().length }})</h3>
            <div class="space-y-3">
              @for (rev of reviews(); track rev.id) {
                <div class="rounded-xl border border-gray-200 p-4 dark:border-gray-800">
                  <div class="flex items-center justify-between">
                    <span class="text-sm font-semibold text-gray-900 dark:text-white">{{ getServiceName(rev.serviceId) }}</span>
                    <span class="text-xs font-semibold text-amber-600 dark:text-amber-400">{{ rev.rating }} / 5 ★</span>
                  </div>
                  <p class="mt-1.5 text-sm text-gray-600 dark:text-gray-300">"{{ rev.comment }}"</p>
                </div>
              } @empty {
                <p class="text-sm text-gray-500 dark:text-gray-400">No reviews submitted by this customer yet.</p>
              }
            </div>
          </div>
        </div>
      </div>
    } @else {
      <div class="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-white/[0.03]">
        <p class="text-sm text-gray-500 dark:text-gray-400">Customer record not found.</p>
        <a routerLink="/admin/customers" class="mt-3 inline-block text-sm font-semibold text-brand-600">
          Return to Customers
        </a>
      </div>
    }
  `,
})
export class AdminCustomerDetailComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly route = inject(ActivatedRoute);
  private readonly customerService = inject(CustomerService);

  private readonly customerId = this.route.snapshot.paramMap.get('id') ?? '';
  readonly employees = this.store.employees;
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly customer = computed(
    () => this.store.customers().find((c) => c.id === this.customerId) ?? null,
  );

  readonly appointments = computed(() =>
    this.store
      .appointments()
      .filter((a) => a.customerId === this.customerId)
      .sort((a, b) => `${b.date} ${b.startTime}`.localeCompare(`${a.date} ${a.startTime}`)),
  );

  readonly reviews = computed(() =>
    this.store.reviews().filter((r) => r.customerId === this.customerId),
  );

  readonly totalSpentKes = computed(() => {
    const payments = this.store.payments();
    return this.appointments().reduce(
      (sum, a) => sum + computeAppointmentPaymentSummary(a, payments).paidAmountKes,
      0,
    );
  });

  readonly avgRating = computed(() => {
    const list = this.reviews();
    if (list.length === 0) return 'N/A';
    return `${(list.reduce((s, r) => s + r.rating, 0) / list.length).toFixed(1)} ★`;
  });

  preferredEmployeeId = '';
  preferences = '';
  internalNotes = '';

  readonly formatKes = formatKes;
  readonly resolveAssetUrl = resolveAssetUrl;
  readonly getInitials = getInitials;
  readonly getAvatarTone = getAvatarTone;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;
  readonly getPayLabel = getPaymentStatusLabel;
  readonly getPayColor = getPaymentStatusBadgeColor;

  constructor() {
    const cust = this.customer();
    if (cust) {
      this.preferredEmployeeId = cust.preferredEmployeeId ?? '';
      this.preferences = cust.preferences;
      this.internalNotes = cust.internalNotes;
    }
  }

  getServiceName(serviceId: string): string {
    return this.store.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getEmployeeName(employeeId: string): string {
    return this.employees().find((e) => e.id === employeeId)?.fullName ?? 'Specialist';
  }

  getPaymentSummary(apt: Appointment) {
    return computeAppointmentPaymentSummary(apt, this.store.payments());
  }

  saveNotes(): void {
    const cust = this.customer();
    if (!cust) return;
    this.errorMsg.set('');
    this.customerService
      .updateCustomerNotes(cust.id, {
        preferredEmployeeId: this.preferredEmployeeId || undefined,
        preferences: this.preferences,
        internalNotes: this.internalNotes,
      })
      .subscribe({
        next: () => this.noticeMsg.set('Customer CRM notes updated.'),
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }
}
