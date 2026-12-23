export type BookingMode = 'MANUAL_APPROVAL' | 'AUTO_CONFIRM';

export const SUPPORTED_CURRENCIES = [
  { code: 'KES', label: 'KES - Kenyan Shilling' },
  { code: 'USD', label: 'USD - US Dollar' },
  { code: 'EUR', label: 'EUR - Euro' },
  { code: 'GBP', label: 'GBP - British Pound' },
  { code: 'CAD', label: 'CAD - Canadian Dollar' },
  { code: 'TZS', label: 'TZS - Tanzanian Shilling' },
  { code: 'UGX', label: 'UGX - Ugandan Shilling' },
  { code: 'NGN', label: 'NGN - Nigerian Naira' },
  { code: 'ZAR', label: 'ZAR - South African Rand' },
] as const;

export interface BusinessSettings {
  businessName: string;
  description: string;
  logoUrl: string;
  location: string;
  phone: string;
  email: string;
  currency: string;
  openingTime: string; // HH:mm
  closingTime: string; // HH:mm
  workingDays: number[]; // 0..6
  publicHolidays: string[]; // YYYY-MM-DD
  bufferMinutes: number;
  cancellationCutoffHours: number;
  advanceBookingDaysLimit: number;
  bookingMode: BookingMode;
  acceptCash: boolean;
  acceptManualMpesa: boolean;
  acceptCard: boolean;
  mpesaPaybillOrTill: string;
  depositPercent?: number;
  paymentInstructions?: string;
}
