import {
  computeAppointmentPaymentSummary,
  validatePaymentEntry,
} from './payment-ledger.engine';
import { Appointment, PaymentRecord } from '../models';

function makeAppointment(overrides: Partial<Appointment> = {}): Appointment {
  return {
    id: 'apt-10',
    bookingReference: 'SF-2026-1010',
    customerId: 'cust-1',
    employeeId: 'emp-1',
    serviceId: 'srv-1',
    date: '2026-12-21',
    startTime: '10:00',
    endTime: '11:00',
    status: 'CONFIRMED',
    isWalkIn: false,
    notes: '',
    priceSnapshotKes: 2500,
    createdAt: '',
    updatedAt: '',
    ...overrides,
  };
}

describe('PaymentLedgerEngine', () => {
  it('derives UNPAID, PARTIALLY_PAID, and PAID accurately from non-refunded transactions', () => {
    const apt = makeAppointment();

    expect(computeAppointmentPaymentSummary(apt, []).paymentStatus).toBe('UNPAID');

    const deposit: PaymentRecord = {
      id: 'p1',
      appointmentId: apt.id,
      amountKes: 1000,
      method: 'MPESA',
      reference: 'UA11223344',
      paidAt: '2026-12-21T08:00:00Z',
      recordedByUserId: 'usr-admin',
    };
    const partial = computeAppointmentPaymentSummary(apt, [deposit]);
    expect(partial.paymentStatus).toBe('PARTIALLY_PAID');
    expect(partial.balanceDueKes).toBe(1500);

    const balance: PaymentRecord = {
      id: 'p2',
      appointmentId: apt.id,
      amountKes: 1500,
      method: 'CASH',
      reference: 'CASH-1010',
      paidAt: '2026-12-21T11:00:00Z',
      recordedByUserId: 'usr-admin',
    };
    const settled = computeAppointmentPaymentSummary(apt, [deposit, balance]);
    expect(settled.paymentStatus).toBe('PAID');
    expect(settled.balanceDueKes).toBe(0);
  });

  it('rejects overpayments, missing M-Pesa references, and payments on cancelled bookings', () => {
    const apt = makeAppointment({ priceSnapshotKes: 1000 });

    const noRef = validatePaymentEntry({
      appointment: apt,
      existingPayments: [],
      amountKes: 500,
      method: 'MPESA',
      reference: '',
    });
    expect(noRef.valid).toBeFalse();

    const overpay = validatePaymentEntry({
      appointment: apt,
      existingPayments: [],
      amountKes: 1200,
      method: 'CASH',
      reference: 'CASH-1',
    });
    expect(overpay.valid).toBeFalse();

    const cancelled = validatePaymentEntry({
      appointment: makeAppointment({ status: 'CANCELLED' }),
      existingPayments: [],
      amountKes: 500,
      method: 'CASH',
      reference: 'CASH-2',
    });
    expect(cancelled.valid).toBeFalse();
  });
});
