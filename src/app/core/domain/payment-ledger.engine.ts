import {
  Appointment,
  AppointmentPaymentSummary,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
} from '../models';

export function computeAppointmentPaymentSummary(
  appointment: Appointment,
  allPayments: PaymentRecord[],
): AppointmentPaymentSummary {
  const records = allPayments.filter((p) => p.appointmentId === appointment.id);
  const paidAmountKes = records
    .filter((r) => !r.isRefunded)
    .reduce((sum, r) => sum + r.amountKes, 0);
  const refundedAmountKes = records
    .filter((r) => r.isRefunded)
    .reduce((sum, r) => sum + r.amountKes, 0);

  const totalPriceKes = Math.max(0, appointment.priceSnapshotKes);
  const balanceDueKes = Math.max(0, totalPriceKes - paidAmountKes);

  let paymentStatus: PaymentStatus = 'UNPAID';
  if (paidAmountKes >= totalPriceKes && totalPriceKes > 0) {
    paymentStatus = 'PAID';
  } else if (paidAmountKes > 0) {
    paymentStatus = 'PARTIALLY_PAID';
  }

  return {
    appointmentId: appointment.id,
    totalPriceKes,
    paidAmountKes,
    refundedAmountKes,
    balanceDueKes,
    paymentStatus,
    records,
  };
}

export function validatePaymentEntry(params: {
  appointment: Appointment;
  existingPayments: PaymentRecord[];
  amountKes: number;
  method: PaymentMethod;
  reference: string;
}): { valid: boolean; reason?: string } {
  const { appointment, existingPayments, amountKes, method, reference } = params;

  if (appointment.status === 'CANCELLED' || appointment.status === 'REJECTED') {
    return {
      valid: false,
      reason: 'Payments cannot be recorded against cancelled or rejected appointments.',
    };
  }

  if (!Number.isFinite(amountKes) || amountKes <= 0) {
    return { valid: false, reason: 'Payment amount must be greater than KES 0.' };
  }

  if (method === 'MPESA' && !reference.trim()) {
    return {
      valid: false,
      reason: 'Enter the M-Pesa confirmation reference code.',
    };
  }

  const summary = computeAppointmentPaymentSummary(appointment, existingPayments);
  if (summary.balanceDueKes <= 0) {
    return { valid: false, reason: 'This appointment is already fully paid.' };
  }

  if (amountKes > summary.balanceDueKes) {
    return {
      valid: false,
      reason: `Payment exceeds remaining balance of KES ${summary.balanceDueKes.toLocaleString()}.`,
    };
  }

  return { valid: true };
}
