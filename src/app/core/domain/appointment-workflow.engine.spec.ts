import {
  canCustomerModifyAppointment,
  canTransitionStatus,
} from './appointment-workflow.engine';
import { Appointment, BusinessSettings } from '../models';

const settings: BusinessSettings = {
  businessName: 'SalonFlow',
  description: '',
  logoUrl: '',
  location: 'Nairobi',
  phone: '+254700000000',
  email: 'info@salonflow.co.ke',
  currency: 'KES',
  openingTime: '08:30',
  closingTime: '18:30',
  workingDays: [1, 2, 3, 4, 5, 6],
  publicHolidays: [],
  bufferMinutes: 15,
  cancellationCutoffHours: 6,
  advanceBookingDaysLimit: 30,
  bookingMode: 'MANUAL_APPROVAL',
  acceptCash: true,
  acceptManualMpesa: true,
  acceptCard: true,
  mpesaPaybillOrTill: 'Till 12345',
};

describe('AppointmentWorkflowEngine', () => {
  it('blocks terminal CANCELLED or REJECTED appointments from becoming COMPLETED', () => {
    expect(canTransitionStatus('CANCELLED', 'COMPLETED', 'ADMIN').allowed).toBeFalse();
    expect(canTransitionStatus('REJECTED', 'COMPLETED', 'ADMIN').allowed).toBeFalse();
    expect(canTransitionStatus('COMPLETED', 'IN_PROGRESS', 'EMPLOYEE').allowed).toBeFalse();
  });

  it('enforces role permissions for status transitions', () => {
    expect(canTransitionStatus('PENDING', 'CONFIRMED', 'ADMIN').allowed).toBeTrue();
    expect(canTransitionStatus('PENDING', 'CONFIRMED', 'EMPLOYEE').allowed).toBeFalse();
    expect(canTransitionStatus('CONFIRMED', 'IN_PROGRESS', 'EMPLOYEE').allowed).toBeTrue();
    expect(canTransitionStatus('IN_PROGRESS', 'COMPLETED', 'EMPLOYEE').allowed).toBeTrue();
    expect(canTransitionStatus('PENDING', 'CANCELLED', 'CUSTOMER').allowed).toBeTrue();
  });

  it('enforces cancellation cutoff hours for customers', () => {
    const apt: Appointment = {
      id: 'apt-1',
      bookingReference: 'SF-2026-1001',
      customerId: 'c1',
      employeeId: 'e1',
      serviceId: 's1',
      date: '2026-12-21',
      startTime: '14:00',
      endTime: '15:00',
      status: 'CONFIRMED',
      isWalkIn: false,
      notes: '',
      priceSnapshotKes: 1000,
      createdAt: '',
      updatedAt: '',
    };

    const tooClose = new Date(2026, 11, 21, 10, 0, 0); // 4 hours before
    expect(canCustomerModifyAppointment(apt, settings, tooClose).allowed).toBeFalse();

    const earlyEnough = new Date(2026, 11, 21, 6, 0, 0); // 8 hours before
    expect(canCustomerModifyAppointment(apt, settings, earlyEnough).allowed).toBeTrue();
  });
});
