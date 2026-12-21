export interface WorkingHourSlot {
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  isWorking: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  breakStart?: string; // HH:mm
  breakEnd?: string; // HH:mm
}

export type TimeOffType = 'LEAVE' | 'BREAK' | 'BLOCKED';

export interface TimeOffPeriod {
  id: string;
  employeeId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startTime?: string; // HH:mm (optional partial-day block)
  endTime?: string; // HH:mm
  reason: string;
  type: TimeOffType;
}

export interface Employee {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  specialization: string;
  bio: string;
  avatarUrl?: string;
  active: boolean;
  serviceIds: string[];
  workingHours: WorkingHourSlot[];
  timeOff: TimeOffPeriod[];
}
