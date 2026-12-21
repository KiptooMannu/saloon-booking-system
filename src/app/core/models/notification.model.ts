import { UserRole } from './user.model';

export type NotificationType =
  | 'BOOKING_SUBMITTED'
  | 'BOOKING_CONFIRMED'
  | 'BOOKING_REJECTED'
  | 'BOOKING_CANCELLED'
  | 'BOOKING_RESCHEDULED'
  | 'APPOINTMENT_REMINDER'
  | 'PAYMENT_RECEIPT';

export interface NotificationLog {
  id: string;
  appointmentId?: string;
  recipientUserId?: string;
  recipientEmail: string;
  recipientName: string;
  type: NotificationType;
  channel: 'EMAIL';
  subject: string;
  message: string;
  status: 'SENT' | 'QUEUED';
  isRead?: boolean;
  sentAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorUserId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: 'APPOINTMENT' | 'PAYMENT' | 'SERVICE' | 'EMPLOYEE' | 'SETTINGS' | 'REVIEW';
  entityId: string;
  summary: string;
  timestamp: string;
}
