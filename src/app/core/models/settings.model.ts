export type BookingMode = 'MANUAL_APPROVAL' | 'AUTO_CONFIRM';

export interface BusinessSettings {
  businessName: string;
  description: string;
  logoUrl: string;
  location: string;
  phone: string;
  email: string;
  currency: 'KES';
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
}
