export type AppointmentStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'NO_SHOW';

export interface Appointment {
  id: string;
  bookingReference: string;
  customerId: string;
  employeeId: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  status: AppointmentStatus;
  isWalkIn: boolean;
  notes: string;
  cancellationReason?: string;
  priceSnapshotKes: number;
  depositAmountKes?: number;
  depositPaid?: boolean;
  depositPaidAt?: string;
  promoCode?: string;
  discountAmountKes?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TimeSlotOption {
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  availableEmployeeIds: string[];
}

export interface BookingRequest {
  customerId?: string;
  newCustomerName?: string;
  newCustomerPhone?: string;
  newCustomerEmail?: string;
  serviceId: string;
  employeeId: string | 'ANY';
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  notes?: string;
  isWalkIn?: boolean;
  promoCode?: string;
}
