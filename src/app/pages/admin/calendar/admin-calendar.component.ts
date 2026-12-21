import { CommonModule } from '@angular/common';
import {
  Component,
  computed,
  effect,
  inject,
  NgZone,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { RouterModule } from '@angular/router';
import { FullCalendarComponent, FullCalendarModule } from '@fullcalendar/angular';
import { CalendarOptions, DateSelectInfo, EventClickInfo, EventInput } from 'fullcalendar';
import dayGridPlugin from 'fullcalendar/daygrid';
import interactionPlugin from 'fullcalendar/interaction';
import themePlugin from 'fullcalendar/themes/classic';
import timeGridPlugin from 'fullcalendar/timegrid';
import { getAllowedNextStatuses } from '../../../core/domain/appointment-workflow.engine';
import { getTodayIsoDate } from '../../../core/domain/availability.engine';
import { computeAppointmentPaymentSummary } from '../../../core/domain/payment-ledger.engine';
import {
  Appointment,
  AppointmentStatus,
  TimeSlotOption,
} from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AvailabilityService } from '../../../core/services/availability.service';
import { CustomerService } from '../../../core/services/customer.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import {
  formatKes,
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
  getPaymentStatusBadgeColor,
  getPaymentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';
import {
  getChevronLeftIcon,
  getChevronRightIcon,
  mapAppointmentStatusToCalendarColor,
  renderSalonCalendarEvent,
} from './calendar-event-renderer';

@Component({
  selector: 'app-admin-calendar',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    FullCalendarModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './admin-calendar.component.html',
})
export class AdminCalendarComponent implements OnInit {
  private readonly store = inject(SalonFlowStoreService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly availabilityService = inject(AvailabilityService);
  private readonly customerService = inject(CustomerService);
  private readonly ngZone = inject(NgZone);

  @ViewChild('calendar') calendarComponent?: FullCalendarComponent;

  readonly employees = this.store.employees;
  readonly services = this.store.services;
  readonly customers = this.store.customers;

  readonly filterEmployeeId = signal<string>('ALL');
  readonly filterServiceId = signal<string>('ALL');
  readonly filterStatus = signal<string>('ALL');
  readonly currentView = signal<'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'>(
    'dayGridMonth',
  );

  readonly selectedAppointment = signal<Appointment | null>(null);
  readonly isWalkInModalOpen = signal<boolean>(false);
  readonly walkInMode = signal<'EXISTING' | 'NEW'>('EXISTING');
  readonly walkInSlots = signal<TimeSlotOption[]>([]);
  readonly walkInUnavailableReason = signal<string>('');

  readonly rescheduleMode = signal<boolean>(false);
  readonly rescheduleDate = signal<string>(getTodayIsoDate());
  readonly rescheduleTime = signal<string>('');
  readonly rescheduleSlots = signal<TimeSlotOption[]>([]);
  readonly cancelReason = signal<string>('');

  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly filteredAppointments = computed(() => {
    const emp = this.filterEmployeeId();
    const srv = this.filterServiceId();
    const status = this.filterStatus();
    return this.store.appointments().filter((a) => {
      if (emp !== 'ALL' && a.employeeId !== emp) return false;
      if (srv !== 'ALL' && a.serviceId !== srv) return false;
      if (status !== 'ALL' && a.status !== status) return false;
      return true;
    });
  });

  readonly calendarEvents = computed<EventInput[]>(() =>
    this.filteredAppointments().map((apt) => {
      const cust = this.getCustomerName(apt.customerId);
      const srv = this.getServiceName(apt.serviceId);
      const emp = this.getEmployeeName(apt.employeeId);
      return {
        id: apt.id,
        title: `${cust} · ${srv} (${emp})`,
        start: `${apt.date}T${apt.startTime}:00`,
        end: `${apt.date}T${apt.endTime}:00`,
        extendedProps: {
          calendar: mapAppointmentStatusToCalendarColor(apt.status),
          appointmentId: apt.id,
        },
      };
    }),
  );

  readonly walkInForm = new FormGroup({
    existingCustomerId: new FormControl('', { nonNullable: true }),
    newCustomerName: new FormControl('', { nonNullable: true }),
    newCustomerPhone: new FormControl('', { nonNullable: true }),
    newCustomerEmail: new FormControl('', { nonNullable: true }),
    serviceId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    employeeId: new FormControl<string>('ANY', { nonNullable: true }),
    date: new FormControl(getTodayIsoDate(), {
      nonNullable: true,
      validators: [Validators.required],
    }),
    startTime: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    isWalkIn: new FormControl(true, { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
  });

  calendarOptions!: CalendarOptions;

  readonly formatKes = formatKes;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;
  readonly getPayLabel = getPaymentStatusLabel;
  readonly getPayColor = getPaymentStatusBadgeColor;

  constructor() {
    effect(() => {
      const events = this.calendarEvents();
      const api = this.calendarComponent?.getApi();
      if (api) {
        api.removeAllEvents();
        events.forEach((ev) => api.addEvent(ev));
      }
    });
  }

  ngOnInit(): void {
    this.initCalendarOptions();
  }

  changeView(view: 'dayGridMonth' | 'timeGridWeek' | 'timeGridDay'): void {
    this.currentView.set(view);
    this.calendarComponent?.getApi()?.changeView(view);
  }

  openNewBookingModal(prefillDate = getTodayIsoDate(), isWalkIn = true): void {
    this.errorMsg.set('');
    const firstSrv = this.services().find((s) => s.active);
    const firstCust = this.customers()[0];
    this.walkInMode.set('EXISTING');
    this.walkInForm.reset({
      existingCustomerId: firstCust?.id ?? '',
      newCustomerName: '',
      newCustomerPhone: '+254 7',
      newCustomerEmail: '',
      serviceId: firstSrv?.id ?? '',
      employeeId: 'ANY',
      date: prefillDate,
      startTime: '',
      isWalkIn,
      notes: isWalkIn ? 'Walk-in reception booking.' : '',
    });
    this.isWalkInModalOpen.set(true);
    this.refreshWalkInSlots();
  }

  refreshWalkInSlots(): void {
    const { serviceId, employeeId, date } = this.walkInForm.getRawValue();
    if (!serviceId || !date) {
      this.walkInSlots.set([]);
      return;
    }
    this.availabilityService
      .getAvailableSlots({ serviceId, date, employeeId: employeeId || 'ANY' })
      .subscribe((res) => {
        this.walkInSlots.set(res.slots);
        this.walkInUnavailableReason.set(res.unavailableReason ?? '');
        if (!res.slots.some((s) => s.startTime === this.walkInForm.controls.startTime.value)) {
          this.walkInForm.controls.startTime.setValue(res.slots[0]?.startTime ?? '');
        }
      });
  }

  submitWalkInOrBooking(): void {
    this.errorMsg.set('');
    const raw = this.walkInForm.getRawValue();
    if (!raw.serviceId || !raw.date || !raw.startTime) {
      this.errorMsg.set('Select a service, date, and available time slot.');
      return;
    }

    let customerId = raw.existingCustomerId;
    if (this.walkInMode() === 'NEW') {
      if (!raw.newCustomerName.trim() || !raw.newCustomerPhone.trim()) {
        this.errorMsg.set('Enter the new customer name and phone number.');
        return;
      }
      this.customerService
        .createWalkInCustomer({
          fullName: raw.newCustomerName.trim(),
          phone: raw.newCustomerPhone.trim(),
          email: raw.newCustomerEmail.trim() || undefined,
          avatarUrl: '/images/user/user-12.jpg',
          internalNotes: 'Registered via walk-in desk.',
        })
        .subscribe({
          next: (customer) => this.createWalkInAppointment(customer.id, raw),
          error: (err: Error) => this.errorMsg.set(err.message),
        });
      return;
    }

    if (!customerId) {
      this.errorMsg.set('Select or register a customer.');
      return;
    }

    this.createWalkInAppointment(customerId, raw);
  }

  private createWalkInAppointment(customerId: string, raw: {
    serviceId: string;
    employeeId: string;
    date: string;
    startTime: string;
    isWalkIn: boolean;
    notes: string;
  }): void {
    this.appointmentService
      .createAppointment({
        customerId,
        serviceId: raw.serviceId,
        employeeId: raw.employeeId || 'ANY',
        date: raw.date,
        startTime: raw.startTime,
        isWalkIn: raw.isWalkIn,
        notes: raw.notes,
      })
      .subscribe({
        next: (created) => {
          this.isWalkInModalOpen.set(false);
          this.noticeMsg.set(
            `Scheduled ${created.bookingReference} (${created.date} ${created.startTime}).`,
          );
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  getAllowedTransitions(status: AppointmentStatus): AppointmentStatus[] {
    return getAllowedNextStatuses(status, 'ADMIN');
  }

  transitionSelectedStatus(nextStatus: AppointmentStatus): void {
    const apt = this.selectedAppointment();
    if (!apt) return;
    this.errorMsg.set('');
    this.appointmentService
      .updateAppointmentStatus(apt.id, nextStatus, this.cancelReason())
      .subscribe({
        next: (updated) => {
          this.selectedAppointment.set(updated);
          this.cancelReason.set('');
          this.noticeMsg.set(`Appointment ${updated.bookingReference} marked ${nextStatus}.`);
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  openRescheduleSection(): void {
    const apt = this.selectedAppointment();
    if (!apt) return;
    this.rescheduleMode.set(true);
    this.rescheduleDate.set(apt.date);
    this.rescheduleTime.set('');
    this.loadRescheduleSlots();
  }

  loadRescheduleSlots(): void {
    const apt = this.selectedAppointment();
    if (!apt || !this.rescheduleDate()) return;
    this.availabilityService
      .getAvailableSlots({
        serviceId: apt.serviceId,
        date: this.rescheduleDate(),
        employeeId: apt.employeeId,
        excludeAppointmentId: apt.id,
      })
      .subscribe((res) => {
        this.rescheduleSlots.set(res.slots);
      });
  }

  confirmReschedule(): void {
    const apt = this.selectedAppointment();
    if (!apt || !this.rescheduleDate() || !this.rescheduleTime()) return;
    this.appointmentService
      .rescheduleAppointment({
        appointmentId: apt.id,
        date: this.rescheduleDate(),
        startTime: this.rescheduleTime(),
      })
      .subscribe({
        next: (updated) => {
          this.selectedAppointment.set(updated);
          this.rescheduleMode.set(false);
          this.noticeMsg.set(
            `Rescheduled ${updated.bookingReference} to ${updated.date} ${updated.startTime}.`,
          );
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  getPaymentSummary(apt: Appointment) {
    return computeAppointmentPaymentSummary(apt, this.store.payments());
  }

  getCustomerName(customerId: string): string {
    return this.customers().find((c) => c.id === customerId)?.fullName ?? 'Walk-in Guest';
  }

  getCustomerPhone(customerId: string): string {
    return this.customers().find((c) => c.id === customerId)?.phone ?? '';
  }

  getServiceName(serviceId: string): string {
    return this.services().find((s) => s.id === serviceId)?.name ?? 'Service';
  }

  getEmployeeName(employeeId: string): string {
    return this.employees().find((e) => e.id === employeeId)?.fullName ?? 'Specialist';
  }

  private initCalendarOptions(): void {
    const isRtl =
      typeof document !== 'undefined' && document.documentElement.dir === 'rtl';

    this.calendarOptions = {
      plugins: [themePlugin, dayGridPlugin, timeGridPlugin, interactionPlugin],
      initialView: this.currentView(),
      direction: isRtl ? 'rtl' : 'ltr',
      headerToolbar: {
        start: 'prev,next today',
        center: 'title',
        end: '',
      },
      buttons: {
        prev: {
          iconContent: { html: getChevronLeftIcon() },
          className:
            'flex size-9 p-0 items-center justify-center rounded-lg border border-gray-200 bg-transparent text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300',
        },
        next: {
          iconContent: { html: getChevronRightIcon() },
          className:
            'flex size-9 p-0 items-center justify-center rounded-lg border border-gray-200 bg-transparent text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:text-gray-300',
        },
      },
      height: 'auto',
      slotMinTime: '08:00:00',
      slotMaxTime: '19:30:00',
      allDaySlot: false,
      selectable: true,
      events: this.calendarEvents(),
      select: (info: DateSelectInfo) => {
        this.ngZone.run(() => {
          const dateStr = info.startStr ? info.startStr.split('T')[0] : getTodayIsoDate();
          this.openNewBookingModal(dateStr, true);
        });
      },
      eventClick: (info: EventClickInfo) => {
        this.ngZone.run(() => {
          const aptId = info.event.extendedProps?.['appointmentId'] ?? info.event.id;
          const found = this.store.appointments().find((a) => a.id === aptId) ?? null;
          this.rescheduleMode.set(false);
          this.cancelReason.set('');
          this.errorMsg.set('');
          this.selectedAppointment.set(found);
        });
      },
      eventContent: (arg) => renderSalonCalendarEvent(arg),
    };
  }
}
