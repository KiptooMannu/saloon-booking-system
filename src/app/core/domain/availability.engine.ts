import {
  Appointment,
  BusinessSettings,
  Employee,
  SalonService,
  TimeSlotOption,
} from '../models';

export function timeToMinutes(hhmm: string): number {
  const parts = hhmm.split(':');
  if (parts.length !== 2) return NaN;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isInteger(h) || !Number.isInteger(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return NaN;
  }
  return h * 60 + m;
}

export function minutesToTime(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.floor(totalMinutes)));
  const h = String(Math.floor(clamped / 60)).padStart(2, '0');
  const m = String(clamped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function intervalsOverlap(
  aStart: number,
  aEnd: number,
  bStart: number,
  bEnd: number,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function parseIsoDateLocal(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day);
  if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
    return null;
  }
  return d;
}

export function getTodayIsoDate(referenceNow = new Date()): string {
  const yyyy = referenceNow.getFullYear();
  const mm = String(referenceNow.getMonth() + 1).padStart(2, '0');
  const dd = String(referenceNow.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export interface AvailabilityQueryParams {
  date: string;
  service: SalonService;
  employees: Employee[];
  appointments: Appointment[];
  settings: BusinessSettings;
  employeeId?: string | 'ANY';
  excludeAppointmentId?: string;
  slotIntervalMinutes?: number;
  referenceNow?: Date;
}

export interface AvailabilityResult {
  date: string;
  slots: TimeSlotOption[];
  unavailableReason?: string;
}

export function calculateAvailableSlots(
  params: AvailabilityQueryParams,
): AvailabilityResult {
  const {
    date,
    service,
    employees,
    appointments,
    settings,
    employeeId = 'ANY',
    excludeAppointmentId,
    slotIntervalMinutes = 30,
    referenceNow = new Date(),
  } = params;

  if (!service.active) {
    return { date, slots: [], unavailableReason: 'This service is currently inactive.' };
  }

  const targetDate = parseIsoDateLocal(date);
  if (!targetDate) {
    return { date, slots: [], unavailableReason: 'Invalid appointment date.' };
  }

  const todayMidnight = new Date(
    referenceNow.getFullYear(),
    referenceNow.getMonth(),
    referenceNow.getDate(),
  );
  const diffDays = Math.round(
    (targetDate.getTime() - todayMidnight.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays < 0) {
    return { date, slots: [], unavailableReason: 'Cannot book appointments in the past.' };
  }

  if (diffDays > settings.advanceBookingDaysLimit) {
    return {
      date,
      slots: [],
      unavailableReason: `Bookings are open up to ${settings.advanceBookingDaysLimit} days in advance.`,
    };
  }

  const dayOfWeek = targetDate.getDay();
  if (!settings.workingDays.includes(dayOfWeek)) {
    return { date, slots: [], unavailableReason: 'The salon is closed on this day.' };
  }

  if (settings.publicHolidays.includes(date)) {
    return { date, slots: [], unavailableReason: 'The salon is closed for a public holiday.' };
  }

  const businessOpen = timeToMinutes(settings.openingTime);
  const businessClose = timeToMinutes(settings.closingTime);
  if (Number.isNaN(businessOpen) || Number.isNaN(businessClose) || businessClose <= businessOpen) {
    return { date, slots: [], unavailableReason: 'Invalid business operating hours.' };
  }

  const candidateEmployees = employees.filter((emp) => {
    if (!emp.active) return false;
    const performsService =
      emp.serviceIds.includes(service.id) || service.assignedEmployeeIds.includes(emp.id);
    if (!performsService) return false;
    if (employeeId !== 'ANY' && emp.id !== employeeId) return false;
    return true;
  });

  if (candidateEmployees.length === 0) {
    return {
      date,
      slots: [],
      unavailableReason: 'No active specialists are assigned to this service.',
    };
  }

  const isToday = diffDays === 0;
  const nowMinutes = referenceNow.getHours() * 60 + referenceNow.getMinutes();
  const slotMap = new Map<string, Set<string>>();

  for (const emp of candidateEmployees) {
    const wh = emp.workingHours.find((w) => w.dayOfWeek === dayOfWeek);
    if (!wh || !wh.isWorking) continue;

    const empStart = timeToMinutes(wh.startTime);
    const empEnd = timeToMinutes(wh.endTime);
    if (Number.isNaN(empStart) || Number.isNaN(empEnd)) continue;

    const effectiveStart = Math.max(businessOpen, empStart);
    const effectiveEnd = Math.min(businessClose, empEnd);
    if (effectiveEnd - effectiveStart < service.durationMinutes) continue;

    // Check full-day time off
    const dayBlocks = emp.timeOff.filter(
      (t) => t.startDate <= date && date <= t.endDate,
    );
    const hasFullDayOff = dayBlocks.some((b) => !b.startTime || !b.endTime);
    if (hasFullDayOff) continue;

    const breakStart = wh.breakStart ? timeToMinutes(wh.breakStart) : NaN;
    const breakEnd = wh.breakEnd ? timeToMinutes(wh.breakEnd) : NaN;
    const hasBreak =
      !Number.isNaN(breakStart) && !Number.isNaN(breakEnd) && breakEnd > breakStart;

    const empActiveAppointments = appointments.filter(
      (apt) =>
        apt.id !== excludeAppointmentId &&
        apt.employeeId === emp.id &&
        apt.date === date &&
        (apt.status === 'PENDING' ||
          apt.status === 'CONFIRMED' ||
          apt.status === 'IN_PROGRESS'),
    );

    for (
      let cursor = effectiveStart;
      cursor + service.durationMinutes <= effectiveEnd;
      cursor += slotIntervalMinutes
    ) {
      if (isToday && cursor <= nowMinutes) continue;

      const slotEnd = cursor + service.durationMinutes;

      if (hasBreak && intervalsOverlap(cursor, slotEnd, breakStart, breakEnd)) {
        continue;
      }

      const overlapsTimeOff = dayBlocks.some((b) => {
        if (!b.startTime || !b.endTime) return true;
        const bStart = timeToMinutes(b.startTime);
        const bEnd = timeToMinutes(b.endTime);
        return (
          !Number.isNaN(bStart) &&
          !Number.isNaN(bEnd) &&
          intervalsOverlap(cursor, slotEnd, bStart, bEnd)
        );
      });
      if (overlapsTimeOff) continue;

      const overlapsAppointment = empActiveAppointments.some((apt) => {
        const aptStart = timeToMinutes(apt.startTime);
        const aptEnd = timeToMinutes(apt.endTime);
        if (Number.isNaN(aptStart) || Number.isNaN(aptEnd)) return false;
        const buffer = Math.max(0, settings.bufferMinutes);
        return intervalsOverlap(
          cursor,
          slotEnd + buffer,
          aptStart,
          aptEnd + buffer,
        );
      });
      if (overlapsAppointment) continue;

      const startKey = minutesToTime(cursor);
      let set = slotMap.get(startKey);
      if (!set) {
        set = new Set<string>();
        slotMap.set(startKey, set);
      }
      set.add(emp.id);
    }
  }

  const slots: TimeSlotOption[] = Array.from(slotMap.entries())
    .sort(([a], [b]) => timeToMinutes(a) - timeToMinutes(b))
    .map(([startTime, empSet]) => ({
      startTime,
      endTime: minutesToTime(timeToMinutes(startTime) + service.durationMinutes),
      availableEmployeeIds: Array.from(empSet),
    }));

  return {
    date,
    slots,
    unavailableReason: slots.length === 0 ? 'No open slots remain for this date.' : undefined,
  };
}

export interface SlotValidationResult {
  valid: boolean;
  assignedEmployeeId?: string;
  endTime?: string;
  reason?: string;
}

export function validateBookingSlot(
  params: AvailabilityQueryParams & {
    startTime: string;
    preferredEmployeeId?: string;
  },
): SlotValidationResult {
  const availability = calculateAvailableSlots(params);
  if (availability.slots.length === 0) {
    return {
      valid: false,
      reason: availability.unavailableReason || 'No slots available on this date.',
    };
  }

  const matchingSlot = availability.slots.find(
    (s) => s.startTime === params.startTime,
  );
  if (!matchingSlot) {
    return {
      valid: false,
      reason: `Selected time (${params.startTime}) is no longer available.`,
    };
  }

  if (params.employeeId && params.employeeId !== 'ANY') {
    if (!matchingSlot.availableEmployeeIds.includes(params.employeeId)) {
      return {
        valid: false,
        reason: 'Selected specialist is no longer available at that time.',
      };
    }
    return {
      valid: true,
      assignedEmployeeId: params.employeeId,
      endTime: matchingSlot.endTime,
    };
  }

  const preferredAvailable =
    params.preferredEmployeeId &&
    matchingSlot.availableEmployeeIds.includes(params.preferredEmployeeId)
      ? params.preferredEmployeeId
      : matchingSlot.availableEmployeeIds[0];

  return {
    valid: true,
    assignedEmployeeId: preferredAvailable,
    endTime: matchingSlot.endTime,
  };
}
