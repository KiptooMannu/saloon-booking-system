import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  EventEmitter,
  inject,
  Input,
  OnChanges,
  Output,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { computeAppointmentPaymentSummary } from '../../../core/domain/payment-ledger.engine';
import { Appointment, PaymentRecord, TimeSlotOption } from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AvailabilityService } from '../../../core/services/availability.service';
import { PaymentService } from '../../../core/services/payment.service';
import { ReviewService } from '../../../core/services/review.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  formatKes,
  getPaymentStatusBadgeColor,
  getPaymentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

export type CustomerModalMode = 'reschedule' | 'cancel' | 'receipt' | 'review' | null;

@Component({
  selector: 'app-customer-booking-actions-modal',
  imports: [
    CommonModule,
    FormsModule,
    ButtonComponent,
    InputDirective,
    BadgeComponent,
    AlertComponent,
  ],
  template: `
    @if (mode && appointment) {
      <div class="fixed inset-0 z-99999 flex items-center justify-center p-4 overflow-y-auto">
        <div class="fixed inset-0 bg-black/50 backdrop-blur-xs" (click)="closeModal()"></div>

        <div
          class="relative z-10 w-full max-w-lg rounded-3xl border border-gray-200 bg-white p-6 shadow-theme-lg dark:border-gray-800 dark:bg-gray-900"
          (click)="$event.stopPropagation()"
        >
          <div class="flex items-start justify-between gap-4 border-b border-gray-100 pb-4 dark:border-gray-800">
            <div>
              <h3 class="text-lg font-semibold text-gray-900 dark:text-white">
                @switch (mode) {
                  @case ('reschedule') { Reschedule Appointment }
                  @case ('cancel') { Cancel Appointment }
                  @case ('receipt') { Payment Receipt }
                  @case ('review') { Rate &amp; Review Service }
                }
              </h3>
              <p class="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                Ref: {{ appointment.bookingReference }} · {{ serviceName }}
              </p>
            </div>
            <button
              type="button"
              (click)="closeModal()"
              class="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/5 dark:hover:text-white"
            >
              ✕
            </button>
          </div>

          @if (errorMsg()) {
            <div class="mt-4">
              <app-alert variant="error" title="Action Blocked" [message]="errorMsg()" />
            </div>
          }

          @switch (mode) {
            @case ('reschedule') {
              <div class="mt-4 space-y-4">
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    New Date
                  </label>
                  <input
                    app-input
                    type="date"
                    [(ngModel)]="newDate"
                    (ngModelChange)="loadSlots()"
                  />
                </div>
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Available Time Slots
                  </label>
                  @if (slots().length > 0) {
                    <div class="grid grid-cols-3 gap-2">
                      @for (slot of slots(); track slot.startTime) {
                        <button
                          type="button"
                          (click)="newStartTime = slot.startTime"
                          class="rounded-lg border px-2.5 py-2 text-xs font-medium tabular-nums"
                          [ngClass]="
                            newStartTime === slot.startTime
                              ? 'border-brand-500 bg-brand-500 text-white'
                              : 'border-gray-200 bg-white text-gray-700 hover:border-brand-400 dark:border-gray-700 dark:bg-gray-950 dark:text-gray-200'
                          "
                        >
                          {{ slot.startTime }}
                        </button>
                      }
                    </div>
                  } @else {
                    <p class="rounded-lg bg-gray-50 p-3 text-xs text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                      {{ unavailableReason() || 'No open slots found for this date.' }}
                    </p>
                  }
                </div>
                <div class="flex justify-end gap-2.5 pt-2">
                  <button app-button variant="outline" type="button" (click)="closeModal()">Close</button>
                  <button
                    app-button
                    type="button"
                    [disabled]="!newStartTime"
                    (click)="submitReschedule()"
                  >
                    Confirm Reschedule
                  </button>
                </div>
              </div>
            }

            @case ('cancel') {
              <div class="mt-4 space-y-4">
                <p class="text-sm text-gray-600 dark:text-gray-300">
                  Policy requires cancellations at least {{ cancellationCutoffHours }} hours before the scheduled start time ({{ appointment.date }} {{ appointment.startTime }}).
                </p>
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Reason (Optional)
                  </label>
                  <textarea
                    rows="3"
                    [(ngModel)]="cancelReason"
                    placeholder="Reason for cancellation..."
                    class="w-full rounded-lg border border-gray-300 bg-transparent px-3.5 py-2 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
                  ></textarea>
                </div>
                <div class="flex justify-end gap-2.5 pt-2">
                  <button app-button variant="outline" type="button" (click)="closeModal()">Keep Booking</button>
                  <button app-button variant="destructive" type="button" (click)="submitCancel()">
                    Cancel Appointment
                  </button>
                </div>
              </div>
            }

            @case ('receipt') {
              @let summary = paymentSummary();
              <div class="mt-4 space-y-4">
                <div class="flex items-center justify-between rounded-xl bg-gray-50 p-3.5 dark:bg-gray-950">
                  <span class="text-xs font-medium text-gray-500 dark:text-gray-400">Payment Status</span>
                  <app-badge [color]="getPayColor(summary.paymentStatus)" size="sm">
                    {{ getPayLabel(summary.paymentStatus) }}
                  </app-badge>
                </div>

                <dl class="space-y-2 text-sm">
                  <div class="flex justify-between">
                    <dt class="text-gray-500 dark:text-gray-400">Service Fee</dt>
                    <dd class="font-medium text-gray-900 dark:text-white tabular-nums">{{ formatKes(summary.totalPriceKes) }}</dd>
                  </div>
                  <div class="flex justify-between">
                    <dt class="text-gray-500 dark:text-gray-400">Total Paid</dt>
                    <dd class="font-semibold text-success-600 dark:text-success-400 tabular-nums">{{ formatKes(summary.paidAmountKes) }}</dd>
                  </div>
                  <div class="flex justify-between border-t border-gray-100 pt-2 dark:border-gray-800">
                    <dt class="text-gray-700 dark:text-gray-200 font-medium">Balance Due</dt>
                    <dd class="font-bold text-gray-900 dark:text-white tabular-nums">{{ formatKes(summary.balanceDueKes) }}</dd>
                  </div>
                </dl>

                @if (summary.records.length > 0) {
                  <div class="border-t border-gray-100 pt-3 dark:border-gray-800">
                    <p class="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Recorded Transactions
                    </p>
                    <div class="space-y-2">
                      @for (rec of summary.records; track rec.id) {
                        <div class="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2 text-xs dark:border-gray-800">
                          <div>
                            <p class="font-medium text-gray-800 dark:text-white">{{ rec.method }} · {{ rec.reference }}</p>
                            <p class="text-gray-400">{{ rec.paidAt | date: 'medium' }}</p>
                          </div>
                          <span class="font-semibold text-gray-900 dark:text-white tabular-nums">
                            {{ formatKes(rec.amountKes) }}
                          </span>
                        </div>
                      }
                    </div>
                  </div>
                }

                <div class="flex justify-end pt-2">
                  <button app-button variant="outline" type="button" (click)="closeModal()">Close</button>
                </div>
              </div>
            }

            @case ('review') {
              <div class="mt-4 space-y-4">
                <div>
                  <label class="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Your Rating
                  </label>
                  <div class="flex gap-2">
                    @for (star of [1, 2, 3, 4, 5]; track star) {
                      <button
                        type="button"
                        (click)="rating = star"
                        class="size-10 rounded-lg border text-sm font-semibold transition-colors"
                        [ngClass]="
                          star <= rating
                            ? 'border-amber-400 bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300'
                            : 'border-gray-200 bg-white text-gray-400 dark:border-gray-700 dark:bg-gray-950'
                        "
                      >
                        ★ {{ star }}
                      </button>
                    }
                  </div>
                </div>
                <div>
                  <label class="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Written Feedback
                  </label>
                  <textarea
                    rows="3"
                    [(ngModel)]="reviewComment"
                    placeholder="Share how your visit with our specialist went..."
                    class="w-full rounded-lg border border-gray-300 bg-transparent px-3.5 py-2 text-sm text-gray-800 dark:border-gray-700 dark:text-white/90"
                  ></textarea>
                </div>
                <div class="flex justify-end gap-2.5 pt-2">
                  <button app-button variant="outline" type="button" (click)="closeModal()">Cancel</button>
                  <button
                    app-button
                    type="button"
                    [disabled]="!reviewComment.trim()"
                    (click)="submitReview()"
                  >
                    Submit Review
                  </button>
                </div>
              </div>
            }
          }
        </div>
      </div>
    }
  `,
})
export class CustomerBookingActionsModalComponent implements OnChanges {
  private readonly availabilityService = inject(AvailabilityService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly paymentService = inject(PaymentService);
  private readonly reviewService = inject(ReviewService);

  @Input() mode: CustomerModalMode = null;
  @Input() appointment: Appointment | null = null;
  @Input() serviceName = 'Salon Service';
  @Input() cancellationCutoffHours = 6;
  @Output() closed = new EventEmitter<void>();
  @Output() completed = new EventEmitter<string>();

  readonly slots = signal<TimeSlotOption[]>([]);
  readonly unavailableReason = signal<string>('');
  readonly errorMsg = signal<string>('');
  readonly receiptRecords = signal<PaymentRecord[]>([]);

  newDate = '';
  newStartTime = '';
  cancelReason = '';
  rating = 5;
  reviewComment = '';

  readonly paymentSummary = computed(() => {
    if (!this.appointment) {
      return {
        appointmentId: '',
        totalPriceKes: 0,
        paidAmountKes: 0,
        refundedAmountKes: 0,
        balanceDueKes: 0,
        paymentStatus: 'UNPAID' as const,
        records: [],
      };
    }
    return computeAppointmentPaymentSummary(this.appointment, this.receiptRecords());
  });

  readonly formatKes = formatKes;
  readonly getPayColor = getPaymentStatusBadgeColor;
  readonly getPayLabel = getPaymentStatusLabel;

  ngOnChanges(): void {
    this.errorMsg.set('');
    if (this.appointment && this.mode === 'reschedule') {
      this.newDate = this.appointment.date;
      this.newStartTime = '';
      this.loadSlots();
    }
    if (this.appointment && this.mode === 'receipt') {
      this.paymentService.getPaymentsForAppointment(this.appointment.id).subscribe({
        next: (records) => this.receiptRecords.set(records),
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
    }
    if (this.mode === 'cancel') {
      this.cancelReason = '';
    }
    if (this.mode === 'review') {
      this.rating = 5;
      this.reviewComment = '';
    }
  }

  loadSlots(): void {
    if (!this.appointment || !this.newDate) return;
    this.availabilityService
      .getAvailableSlots({
        serviceId: this.appointment.serviceId,
        date: this.newDate,
        employeeId: this.appointment.employeeId,
        excludeAppointmentId: this.appointment.id,
      })
      .subscribe({
        next: (res) => {
          this.slots.set(res.slots);
          this.unavailableReason.set(res.unavailableReason ?? '');
        },
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
  }

  submitReschedule(): void {
    if (!this.appointment || !this.newDate || !this.newStartTime) return;
    this.appointmentService
      .rescheduleAppointment({
        appointmentId: this.appointment.id,
        date: this.newDate,
        startTime: this.newStartTime,
      })
      .subscribe({
        next: () => this.completed.emit('Appointment rescheduled.'),
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
  }

  submitCancel(): void {
    if (!this.appointment) return;
    this.appointmentService
      .updateAppointmentStatus(this.appointment.id, 'CANCELLED', this.cancelReason)
      .subscribe({
        next: () => this.completed.emit('Appointment cancelled.'),
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
  }

  submitReview(): void {
    if (!this.appointment || !this.reviewComment.trim()) return;
    this.reviewService
      .submitReview({
        appointmentId: this.appointment.id,
        rating: this.rating,
        comment: this.reviewComment,
      })
      .subscribe({
        next: () => this.completed.emit('Thank you! Your review has been published.'),
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
  }

  closeModal(): void {
    this.closed.emit();
  }
}
