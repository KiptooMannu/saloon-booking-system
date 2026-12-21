export type PaymentMethod = 'CASH' | 'MPESA' | 'CARD';

export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export interface PaymentRecord {
  id: string;
  appointmentId: string;
  amountKes: number;
  method: PaymentMethod;
  reference: string;
  paidAt: string;
  recordedByUserId: string;
  notes?: string;
  isRefunded?: boolean;
}

export interface AppointmentPaymentSummary {
  appointmentId: string;
  totalPriceKes: number;
  paidAmountKes: number;
  refundedAmountKes: number;
  balanceDueKes: number;
  paymentStatus: PaymentStatus;
  records: PaymentRecord[];
}
