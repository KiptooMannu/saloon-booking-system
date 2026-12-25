import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { computeAppointmentPaymentSummary } from '../../../core/domain/payment-ledger.engine';
import { Appointment, PaymentMethod, PaymentRecord } from '../../../core/models';
import { PaymentService } from '../../../core/services/payment.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import {
  formatKes,
  getPaymentStatusBadgeColor,
  getPaymentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-admin-payments',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './admin-payments.component.html',
})
export class AdminPaymentsComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly paymentService = inject(PaymentService);

  readonly statusFilter = signal<'ALL' | 'UNPAID' | 'PARTIALLY_PAID' | 'PAID'>('ALL');
  readonly isRecordModalOpen = signal<boolean>(false);
  readonly receiptAppointment = signal<Appointment | null>(null);
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly billableAppointments = computed(() => {
    const payments = this.store.payments();
    return this.store
      .appointments()
      .filter((a) => a.status !== 'CANCELLED' && a.status !== 'REJECTED')
      .map((apt) => ({
        appointment: apt,
        summary: computeAppointmentPaymentSummary(apt, payments),
      }))
      .sort((a, b) => `${b.appointment.date} ${b.appointment.startTime}`.localeCompare(`${a.appointment.date} ${a.appointment.startTime}`));
  });

  readonly filteredRows = computed(() => {
    const status = this.statusFilter();
    if (status === 'ALL') return this.billableAppointments();
    return this.billableAppointments().filter((r) => r.summary.paymentStatus === status);
  });

  readonly totals = computed(() => {
    const rows = this.billableAppointments();
    const collected = this.store
      .payments()
      .filter((p) => !p.isRefunded)
      .reduce((sum, p) => sum + p.amountKes, 0);
    const outstanding = rows.reduce((sum, r) => sum + r.summary.balanceDueKes, 0);
    const mpesa = this.store
      .payments()
      .filter((p) => !p.isRefunded && p.method === 'MPESA')
      .reduce((sum, p) => sum + p.amountKes, 0);
    const cash = this.store
      .payments()
      .filter((p) => !p.isRefunded && p.method === 'CASH')
      .reduce((sum, p) => sum + p.amountKes, 0);
    const card = this.store
      .payments()
      .filter((p) => !p.isRefunded && p.method === 'CARD')
      .reduce((sum, p) => sum + p.amountKes, 0);
    return { collected, outstanding, mpesa, cash, card };
  });

  readonly recentTransactions = computed(() =>
    [...this.store.payments()].sort((a, b) => b.paidAt.localeCompare(a.paidAt)).slice(0, 12),
  );

  readonly settings = this.store.settings;

  readonly paymentForm = new FormGroup({
    appointmentId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    amountKes: new FormControl(500, {
      nonNullable: true,
      validators: [Validators.required, Validators.min(1)],
    }),
    method: new FormControl<PaymentMethod>('MPESA', { nonNullable: true }),
    reference: new FormControl('', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
  });

  readonly formatKes = formatKes;
  readonly getPayLabel = getPaymentStatusLabel;
  readonly getPayColor = getPaymentStatusBadgeColor;

  openRecordModal(preselected?: Appointment): void {
    this.errorMsg.set('');
    const candidates = this.billableAppointments().filter(
      (r) => r.summary.balanceDueKes > 0,
    );
    const target = preselected
      ? candidates.find((c) => c.appointment.id === preselected.id) ?? candidates[0]
      : candidates[0];

    this.paymentForm.reset({
      appointmentId: target?.appointment.id ?? '',
      amountKes: target?.summary.balanceDueKes ?? 500,
      method: this.settings().acceptManualMpesa ? 'MPESA' : 'CASH',
      reference: '',
      notes: '',
    });
    this.isRecordModalOpen.set(true);
  }

  onAppointmentSelectionChange(): void {
    const id = this.paymentForm.controls.appointmentId.value;
    const match = this.billableAppointments().find((r) => r.appointment.id === id);
    if (match) {
      this.paymentForm.controls.amountKes.setValue(match.summary.balanceDueKes);
    }
  }

  submitPayment(): void {
    this.errorMsg.set('');
    if (this.paymentForm.invalid) {
      this.paymentForm.markAllAsTouched();
      return;
    }

    const raw = this.paymentForm.getRawValue();
    this.paymentService
      .recordPayment({
        appointmentId: raw.appointmentId,
        amountKes: Number(raw.amountKes),
        method: raw.method,
        reference: raw.reference,
        notes: raw.notes,
      })
      .subscribe({
        next: (rec) => {
          this.isRecordModalOpen.set(false);
          this.noticeMsg.set(
            `Recorded ${rec.method} payment of ${formatKes(rec.amountKes)} (Ref: ${rec.reference}).`,
          );
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  openReceipt(apt: Appointment): void {
    this.receiptAppointment.set(apt);
  }

  printReceipt(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  getCustomerName(customerId: string): string {
    return this.store.customers().find((c) => c.id === customerId)?.fullName ?? 'Customer';
  }

  getServiceName(serviceId: string): string {
    return this.store.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getBookingRef(appointmentId: string): string {
    return (
      this.store.appointments().find((a) => a.id === appointmentId)?.bookingReference ??
      appointmentId
    );
  }

  getReceiptRecords(apt: Appointment): PaymentRecord[] {
    return computeAppointmentPaymentSummary(apt, this.store.payments()).records;
  }

  getReceiptSummary(apt: Appointment) {
    return computeAppointmentPaymentSummary(apt, this.store.payments());
  }
}
