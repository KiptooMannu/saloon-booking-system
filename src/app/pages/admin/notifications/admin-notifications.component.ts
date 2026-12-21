import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';

@Component({
  selector: 'app-admin-notifications',
  imports: [CommonModule, PageBreadcrumbComponent, BadgeComponent, ButtonComponent, AlertComponent],
  template: `
    <app-page-breadcrumb pageTitle="Notifications, Reminders & Audit Log" />

    @if (noticeMsg()) {
      <div class="mb-5">
        <app-alert variant="success" title="Reminder Sent" [message]="noticeMsg()" />
      </div>
    }

    <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <!-- Upcoming Reminder Queue -->
      <div class="rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Upcoming Email Reminders</h2>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Email channel active in initial release. SMS and WhatsApp reserved for Phase 3.
        </p>

        <div class="mt-4 space-y-3">
          @for (apt of upcomingAppointments(); track apt.id) {
            <div class="flex items-center justify-between gap-3 rounded-xl border border-gray-200 p-3.5 text-xs dark:border-gray-800">
              <div>
                <p class="font-semibold text-gray-900 dark:text-white">{{ apt.bookingReference }} · {{ getCustomerName(apt.customerId) }}</p>
                <p class="text-gray-500 dark:text-gray-400">{{ apt.date }} at {{ apt.startTime }}</p>
              </div>
              <button app-button size="xs" variant="outline" type="button" (click)="sendReminder(apt.id)">
                Send Reminder
              </button>
            </div>
          } @empty {
            <p class="text-xs text-gray-500 dark:text-gray-400">No upcoming confirmed or pending bookings.</p>
          }
        </div>
      </div>

      <!-- Notification History -->
      <div class="rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-7 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
          Dispatched Email Log ({{ notifications().length }})
        </h2>

        <div class="space-y-2.5 max-h-96 overflow-y-auto custom-scrollbar">
          @for (item of notifications(); track item.id) {
            <div class="rounded-xl border border-gray-200 p-3.5 text-xs dark:border-gray-800">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold text-gray-900 dark:text-white">{{ item.subject }}</span>
                <app-badge color="success" size="sm">{{ item.channel }} · {{ item.status }}</app-badge>
              </div>
              <p class="mt-1 text-gray-600 dark:text-gray-300">{{ item.message }}</p>
              <p class="mt-1 text-gray-400">To: {{ item.recipientName }} ({{ item.recipientEmail }}) · {{ item.sentAt | date: 'medium' }}</p>
            </div>
          }
        </div>
      </div>

      <!-- Administrative Audit Trail -->
      <div class="rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-12 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Administrative Audit Trail</h2>
        <div class="overflow-x-auto">
          <table class="min-w-full text-start text-xs">
            <thead>
              <tr class="border-b border-gray-200 uppercase text-gray-400 dark:border-gray-800">
                <th class="py-2.5 pe-4 text-start font-medium">Timestamp</th>
                <th class="py-2.5 pe-4 text-start font-medium">Actor</th>
                <th class="py-2.5 pe-4 text-start font-medium">Action</th>
                <th class="py-2.5 text-start font-medium">Summary</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
              @for (log of auditLogs(); track log.id) {
                <tr>
                  <td class="py-2.5 pe-4 text-gray-500 dark:text-gray-400">{{ log.timestamp | date: 'medium' }}</td>
                  <td class="py-2.5 pe-4 font-medium text-gray-800 dark:text-white">{{ log.actorName }} ({{ log.actorRole }})</td>
                  <td class="py-2.5 pe-4 font-medium text-brand-600 dark:text-brand-400">{{ log.action }}</td>
                  <td class="py-2.5 text-gray-700 dark:text-gray-300">{{ log.summary }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `,
})
export class AdminNotificationsComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly notificationService = inject(NotificationService);

  readonly noticeMsg = signal<string>('');

  readonly notifications = computed(() =>
    [...this.store.notifications()].sort((a, b) => b.sentAt.localeCompare(a.sentAt)),
  );
  readonly auditLogs = computed(() =>
    [...this.store.auditLogs()].sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
  );
  readonly upcomingAppointments = computed(() =>
    this.store
      .appointments()
      .filter((a) => a.status === 'CONFIRMED' || a.status === 'PENDING')
      .sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)),
  );

  getCustomerName(id: string): string {
    return this.store.customers().find((c) => c.id === id)?.fullName ?? 'Customer';
  }

  sendReminder(appointmentId: string): void {
    this.notificationService.sendAppointmentReminder(appointmentId).subscribe((log) => {
      this.noticeMsg.set(`Queued email reminder for ${log.recipientName}.`);
    });
  }
}
