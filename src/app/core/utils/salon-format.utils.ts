import { AppointmentStatus, PaymentStatus } from '../models';
import { BadgeColor } from '../../shared/components/ui/badge/badge.directive';

let activeCurrencyCode = 'KES';
let activeDepositPercent = 50;

export function setActiveCurrency(currency: string | null | undefined): void {
  const code = (currency ?? '').trim().toUpperCase();
  if (code) {
    activeCurrencyCode = code;
    try {
      localStorage.setItem('salonflow-currency', code);
    } catch {
      // Ignore storage errors.
    }
  }
}

export function getActiveCurrency(): string {
  try {
    const saved = localStorage.getItem('salonflow-currency');
    if (saved) activeCurrencyCode = saved;
  } catch {
    // Ignore storage errors.
  }
  return activeCurrencyCode;
}

export function setActiveDepositPercent(percent: number | null | undefined): void {
  if (typeof percent === 'number' && Number.isFinite(percent)) {
    activeDepositPercent = Math.max(0, Math.min(100, Math.round(percent)));
  }
}

export function getActiveDepositPercent(): number {
  return activeDepositPercent;
}

export function calculateDeposit(amount: number, percent = activeDepositPercent): number {
  const safe = Number.isFinite(amount) ? amount : 0;
  return Math.round((safe * percent) / 100);
}

export function formatMoney(amount: number, currencyOverride?: string): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const code = (currencyOverride ?? getActiveCurrency()).toUpperCase();
  return `${code} ${safe.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
}

export function formatKes(amount: number): string {
  return formatMoney(amount);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} hr` : `${hrs} hr ${rem} min`;
}

export function getAppointmentStatusLabel(status: AppointmentStatus): string {
  const map: Record<AppointmentStatus, string> = {
    PENDING: 'Pending',
    CONFIRMED: 'Confirmed',
    IN_PROGRESS: 'In Progress',
    COMPLETED: 'Completed',
    CANCELLED: 'Cancelled',
    REJECTED: 'Rejected',
    NO_SHOW: 'No-show',
  };
  return map[status];
}

export function getAppointmentStatusBadgeColor(status: AppointmentStatus): BadgeColor {
  switch (status) {
    case 'CONFIRMED':
      return 'success';
    case 'PENDING':
      return 'warning';
    case 'IN_PROGRESS':
      return 'info';
    case 'COMPLETED':
      return 'primary';
    case 'CANCELLED':
    case 'REJECTED':
    case 'NO_SHOW':
      return 'error';
  }
}

export function getPaymentStatusLabel(status: PaymentStatus): string {
  switch (status) {
    case 'PAID':
      return 'Paid';
    case 'PARTIALLY_PAID':
      return 'Partially Paid';
    case 'UNPAID':
      return 'Unpaid';
  }
}

export function getPaymentStatusBadgeColor(status: PaymentStatus): BadgeColor {
  switch (status) {
    case 'PAID':
      return 'success';
    case 'PARTIALLY_PAID':
      return 'warning';
    case 'UNPAID':
      return 'error';
  }
}

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
