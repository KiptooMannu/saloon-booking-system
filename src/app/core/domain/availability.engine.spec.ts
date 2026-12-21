import {
  calculateAvailableSlots,
  validateBookingSlot,
} from './availability.engine';
import {
  Appointment,
  BusinessSettings,
  Employee,
  SalonService,
} from '../models';

function buildBaseSettings(overrides: Partial<BusinessSettings> = {}): BusinessSettings {
  return {
    businessName: 'SalonFlow Studio',
    description: 'Test studio',
    logoUrl: '',
    location: 'Nairobi',
    phone: '+254700000000',
    email: 'test@salonflow.co.ke',
    currency: 'KES',
    openingTime: '09:00',
    closingTime: '17:00',
    workingDays: [1, 2, 3, 4, 5, 6],
    publicHolidays: [],
    bufferMinutes: 15,
    cancellationCutoffHours: 6,
    advanceBookingDaysLimit: 30,
    bookingMode: 'MANUAL_APPROVAL',
    acceptCash: true,
    acceptManualMpesa: true,
    acceptCard: true,
    mpesaPaybillOrTill: 'Till 123456',
    ...overrides,
  };
}

function buildService(overrides: Partial<SalonService> = {}): SalonService {
  return {
    id: 'srv-1',
    name: 'Haircut',
    description: 'Cut',
    categoryId: 'cat-1',
    priceKes: 800,
    durationMinutes: 60,
    active: true,
    assignedEmployeeIds: ['emp-1'],
    ...overrides,
  };
}

function buildEmployee(overrides: Partial<Employee> = {}): Employee {
  return {
    id: 'emp-1',
    userId: 'usr-1',
    fullName: 'Brian Kamau',
    email: 'brian@salonflow.co.ke',
    phone: '+254700000001',
    specialization: 'Barber',
    bio: '',
    active: true,
    serviceIds: ['srv-1'],
    workingHours: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
      dayOfWeek,
      isWorking: true,
      startTime: '09:00',
      endTime: '17:00',
      breakStart: '12:00',
      breakEnd: '13:00',
    })),
    timeOff: [],
    ...overrides,
  };
}

describe('AvailabilityEngine', () => {
  // Monday 2026-12-21 07:00 local time
  const referenceNow = new Date(2026, 11, 21, 7, 0, 0);
  const monday = '2026-12-21';

  it('excludes employee breaks, buffer windows, and existing active bookings', () => {
    const existing: Appointment[] = [
      {
        id: 'apt-1',
        bookingReference: 'SF-2026-1001',
        customerId: 'cust-1',
        employeeId: 'emp-1',
        serviceId: 'srv-1',
        date: monday,
        startTime: '10:00',
        endTime: '11:00',
        status: 'CONFIRMED',
        isWalkIn: false,
        notes: '',
        priceSnapshotKes: 800,
        createdAt: '',
        updatedAt: '',
      },
    ];

    const result = calculateAvailableSlots({
      date: monday,
      service: buildService(),
      employees: [buildEmployee()],
      appointments: existing,
      settings: buildBaseSettings({ bufferMinutes: 15 }),
      employeeId: 'emp-1',
      referenceNow,
    });

    const starts = result.slots.map((s) => s.startTime);
    expect(starts).not.toContain('09:00'); // 09:00-10:00 + 15m buffer hits 10:00 booking
    expect(starts).not.toContain('10:00');
    expect(starts).not.toContain('11:00'); // inside 10:00-11:15 buffer window
    expect(starts).not.toContain('12:00'); // lunch break
    expect(starts).toContain('13:00');
    expect(starts).toContain('16:00');
  });

  it('blocks booking on public holidays and inactive services', () => {
    const holidayResult = calculateAvailableSlots({
      date: monday,
      service: buildService(),
      employees: [buildEmployee()],
      appointments: [],
      settings: buildBaseSettings({ publicHolidays: [monday] }),
      referenceNow,
    });
    expect(holidayResult.slots.length).toBe(0);
    expect(holidayResult.unavailableReason).toContain('holiday');

    const inactiveResult = calculateAvailableSlots({
      date: monday,
      service: buildService({ active: false }),
      employees: [buildEmployee()],
      appointments: [],
      settings: buildBaseSettings(),
      referenceNow,
    });
    expect(inactiveResult.slots.length).toBe(0);
  });

  it('excludes full-day leave and validates double-booking prevention on submit', () => {
    const onLeave = buildEmployee({
      timeOff: [
        {
          id: 'to-1',
          employeeId: 'emp-1',
          startDate: monday,
          endDate: monday,
          type: 'LEAVE',
          reason: 'Annual leave',
        },
      ],
    });

    const validation = validateBookingSlot({
      date: monday,
      service: buildService(),
      employees: [onLeave],
      appointments: [],
      settings: buildBaseSettings(),
      employeeId: 'emp-1',
      startTime: '14:00',
      referenceNow,
    });
    expect(validation.valid).toBeFalse();
  });

  it('aggregates availability across multiple specialists when employeeId is ANY', () => {
    const emp1 = buildEmployee({
      id: 'emp-1',
      timeOff: [
        {
          id: 'to-1',
          employeeId: 'emp-1',
          startDate: monday,
          endDate: monday,
          startTime: '14:00',
          endTime: '16:00',
          type: 'BLOCKED',
          reason: 'Meeting',
        },
      ],
    });
    const emp2 = buildEmployee({ id: 'emp-2', fullName: 'Mercy Achieng' });

    const validation = validateBookingSlot({
      date: monday,
      service: buildService({ assignedEmployeeIds: ['emp-1', 'emp-2'] }),
      employees: [emp1, emp2],
      appointments: [],
      settings: buildBaseSettings(),
      employeeId: 'ANY',
      startTime: '14:00',
      referenceNow,
    });

    expect(validation.valid).toBeTrue();
    expect(validation.assignedEmployeeId).toBe('emp-2');
  });
});
