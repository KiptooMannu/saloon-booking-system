import { Appointment, AppointmentStatus, BusinessSettings, UserRole } from '../models';
import { timeToMinutes } from './availability.engine';

const VALID_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING: ['CONFIRMED', 'REJECTED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED', 'NO_SHOW'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REJECTED: [],
  NO_SHOW: [],
};

export function getAllowedNextStatuses(
  current: AppointmentStatus,
  actorRole: UserRole,
): AppointmentStatus[] {
  const possible = VALID_TRANSITIONS[current] ?? [];
  if (actorRole === 'ADMIN') {
    return possible;
  }
  if (actorRole === 'EMPLOYEE') {
    return possible.filter((next) => next === 'IN_PROGRESS' || next === 'COMPLETED');
  }
  if (actorRole === 'CUSTOMER') {
    return possible.filter((next) => next === 'CANCELLED');
  }
  return [];
}

export function canTransitionStatus(
  from: AppointmentStatus,
  to: AppointmentStatus,
  actorRole: UserRole,
): { allowed: boolean; reason?: string } {
  if (from === to) {
    return { allowed: false, reason: 'Appointment is already in that status.' };
  }

  const structuralNext = VALID_TRANSITIONS[from] ?? [];
  if (!structuralNext.includes(to)) {
    return {
      allowed: false,
      reason: `Cannot move appointment from ${from} to ${to}.`,
    };
  }

  const roleNext = getAllowedNextStatuses(from, actorRole);
  if (!roleNext.includes(to)) {
    return {
      allowed: false,
      reason: `${actorRole} role is not permitted to transition from ${from} to ${to}.`,
    };
  }

  return { allowed: true };
}

export function canCustomerModifyAppointment(
  appointment: Appointment,
  settings: BusinessSettings,
  referenceNow = new Date(),
): { allowed: boolean; reason?: string } {
  if (appointment.status !== 'PENDING' && appointment.status !== 'CONFIRMED') {
    return {
      allowed: false,
      reason: 'Only pending or confirmed appointments can be cancelled or rescheduled.',
    };
  }

  const [year, month, day] = appointment.date.split('-').map(Number);
  const startMinutes = timeToMinutes(appointment.startTime);
  if (!year || !month || !day || Number.isNaN(startMinutes)) {
    return { allowed: false, reason: 'Invalid appointment schedule date.' };
  }

  const aptDateTime = new Date(
    year,
    month - 1,
    day,
    Math.floor(startMinutes / 60),
    startMinutes % 60,
  );
  const hoursUntil = (aptDateTime.getTime() - referenceNow.getTime()) / (1000 * 60 * 60);

  if (hoursUntil < settings.cancellationCutoffHours) {
    return {
      allowed: false,
      reason: `Changes must be requested at least ${settings.cancellationCutoffHours} hours before the appointment.`,
    };
  }

  return { allowed: true };
}

export function generateBookingReference(existingCount: number, now = new Date()): string {
  const year = now.getFullYear();
  const sequence = String(1001 + existingCount).padStart(4, '0');
  return `SF-${year}-${sequence}`;
}
