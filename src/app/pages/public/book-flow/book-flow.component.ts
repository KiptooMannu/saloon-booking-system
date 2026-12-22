import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  computed,
  ElementRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  ViewChild,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import flatpickr from 'flatpickr';
import { getTodayIsoDate } from '../../../core/domain/availability.engine';
import {
  Appointment,
  BusinessSettings,
  Customer,
  Employee,
  SalonService,
  ServiceCategory,
  TimeSlotOption,
} from '../../../core/models';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { AvailabilityService } from '../../../core/services/availability.service';
import { CustomerService } from '../../../core/services/customer.service';
import {
  PublicPortalPayload,
  PublicPortalService,
} from '../../../core/services/public-portal.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  formatDuration,
  formatKes,
  getAppointmentStatusBadgeColor,
  getAppointmentStatusLabel,
} from '../../../core/utils/salon-format.utils';
import { PublicHeaderComponent } from '../../../layout/shell/public-header/public-header.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

const DEFAULT_SETTINGS: BusinessSettings = {
  businessName: 'SalonFlow',
  description: '',
  logoUrl: '/images/logo/salonflow-logo.svg',
  location: '',
  phone: '',
  email: '',
  currency: 'KES',
  openingTime: '08:30',
  closingTime: '18:30',
  workingDays: [1, 2, 3, 4, 5, 6],
  publicHolidays: [],
  bufferMinutes: 15,
  cancellationCutoffHours: 6,
  advanceBookingDaysLimit: 30,
  bookingMode: 'MANUAL_APPROVAL',
  acceptCash: true,
  acceptManualMpesa: true,
  acceptCard: true,
  mpesaPaybillOrTill: '',
};

const PUBLIC_PORTAL_CACHE_KEY = 'salonflow-public-portal-v1';
const PUBLIC_PORTAL_CACHE_TTL_MS = 5 * 60 * 1000;
const SERVICES_PER_PAGE = 6;

@Component({
  selector: 'app-book-flow',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    PublicHeaderComponent,
    ButtonComponent,
    InputDirective,
    BadgeComponent,
    AlertComponent,
  ],
  templateUrl: './book-flow.component.html',
})
export class BookFlowComponent implements OnInit, AfterViewInit, OnDestroy {
  private readonly portalService = inject(PublicPortalService);
  private readonly authService = inject(AuthService);
  private readonly customerService = inject(CustomerService);
  private readonly availabilityService = inject(AvailabilityService);
  private readonly appointmentService = inject(AppointmentService);
  private readonly route = inject(ActivatedRoute);

  private fp?: flatpickr.Instance;
  @ViewChild('dateInput') set dateInputRef(el: ElementRef<HTMLInputElement> | undefined) {
    if (el?.nativeElement && this.currentStep() === 3) {
      this.initDatePicker(el.nativeElement);
    }
  }

  readonly currentStep = signal<1 | 2 | 3 | 4>(1);
  readonly selectedCategoryId = signal<string>('ALL');
  readonly selectedServiceId = signal<string>('');
  readonly selectedEmployeeId = signal<string | 'ANY'>('ANY');
  readonly selectedDate = signal<string>(getTodayIsoDate());
  readonly selectedStartTime = signal<string>('');
  readonly serviceSearch = signal<string>('');
  readonly servicePage = signal<number>(1);
  readonly isLoadingPortal = signal<boolean>(true);
  readonly isRefreshingPortal = signal<boolean>(false);

  readonly settings = signal<BusinessSettings>(DEFAULT_SETTINGS);
  readonly categories = signal<ServiceCategory[]>([]);
  readonly activeServices = signal<SalonService[]>([]);
  readonly employees = signal<Employee[]>([]);
  readonly loggedCustomer = signal<Customer | null>(null);

  readonly availableSlots = signal<TimeSlotOption[]>([]);
  readonly unavailableReason = signal<string>('');
  readonly bookingError = signal<string>('');
  readonly confirmedAppointment = signal<Appointment | null>(null);
  readonly isSubmitting = signal<boolean>(false);

  readonly currentUser = this.authService.currentUser;

  readonly filteredServices = computed(() => {
    const cat = this.selectedCategoryId();
    const search = this.serviceSearch().trim().toLowerCase();
    const list = cat === 'ALL'
      ? this.activeServices()
      : this.activeServices().filter((s) => s.categoryId === cat);
    return search
      ? list.filter((s) =>
          `${s.name} ${s.description}`.toLowerCase().includes(search),
        )
      : list;
  });

  readonly servicePageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredServices().length / SERVICES_PER_PAGE)),
  );

  readonly pagedServices = computed(() => {
    const page = Math.min(this.servicePage(), this.servicePageCount());
    const start = (page - 1) * SERVICES_PER_PAGE;
    return this.filteredServices().slice(start, start + SERVICES_PER_PAGE);
  });

  readonly selectedService = computed<SalonService | null>(() => {
    const id = this.selectedServiceId();
    return this.activeServices().find((s) => s.id === id) ?? null;
  });

  readonly eligibleEmployees = computed<Employee[]>(() => {
    const srv = this.selectedService();
    if (!srv) return [];
    return this.employees().filter(
      (e) =>
        e.active &&
        (e.serviceIds.includes(srv.id) || srv.assignedEmployeeIds.includes(e.id)),
    );
  });

  readonly selectedEmployeeLabel = computed(() => {
    const empId = this.selectedEmployeeId();
    if (empId === 'ANY') return 'Any Available Specialist';
    return this.employees().find((e) => e.id === empId)?.fullName ?? 'Specialist';
  });

  readonly selectedSlotEndTime = computed(() => {
    const slot = this.availableSlots().find(
      (s) => s.startTime === this.selectedStartTime(),
    );
    return slot?.endTime ?? '';
  });

  readonly bookingForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    notes: new FormControl('', { nonNullable: true }),
  });

  readonly formatKes = formatKes;
  readonly formatDuration = formatDuration;
  readonly getStatusLabel = getAppointmentStatusLabel;
  readonly getStatusColor = getAppointmentStatusBadgeColor;

  ngOnInit(): void {
    const preselectedServiceId = this.route.snapshot.queryParamMap.get('serviceId');
    const cached = this.readCachedPortal();
    if (cached) {
      this.applyPortalPayload(cached);
      this.isLoadingPortal.set(false);
    }
    this.loadPortal(preselectedServiceId);

    if (this.currentUser()?.role === 'CUSTOMER') {
      this.customerService.getMyCustomerProfile().subscribe({
        next: (cust) => {
          this.loggedCustomer.set(cust);
          this.bookingForm.patchValue({
            fullName: cust.fullName,
            email: cust.email ?? '',
            phone: cust.phone,
          });
        },
        error: () => {},
      });
    }
  }

  private loadPortal(preselectedServiceId: string | null): void {
    this.isRefreshingPortal.set(true);
    this.portalService.getPortal().subscribe({
      next: (data) => {
        this.applyPortalPayload(data);
        this.writeCachedPortal(data);
        this.isLoadingPortal.set(false);
        this.isRefreshingPortal.set(false);

        if (
          preselectedServiceId &&
          this.activeServices().some((s) => s.id === preselectedServiceId)
        ) {
          this.selectedServiceId.set(preselectedServiceId);
          this.currentStep.set(2);
        }
      },
      error: (err) => {
        this.isLoadingPortal.set(false);
        this.isRefreshingPortal.set(false);
        if (!this.activeServices().length) {
          this.bookingError.set(extractApiError(err));
        }
      },
    });
  }

  private applyPortalPayload(data: PublicPortalPayload): void {
    this.settings.set(data.settings);
    this.categories.set([...data.categories].sort((a, b) => a.sortOrder - b.sortOrder));
    this.activeServices.set(data.services.filter((s) => s.active));
    this.employees.set(data.employees.filter((e) => e.active));
  }

  private readCachedPortal(): PublicPortalPayload | null {
    try {
      const raw = sessionStorage.getItem(PUBLIC_PORTAL_CACHE_KEY);
      if (!raw) return null;
      const cached = JSON.parse(raw) as { savedAt: number; payload: PublicPortalPayload };
      if (Date.now() - cached.savedAt > PUBLIC_PORTAL_CACHE_TTL_MS) return null;
      return cached.payload;
    } catch {
      return null;
    }
  }

  private writeCachedPortal(payload: PublicPortalPayload): void {
    try {
      sessionStorage.setItem(
        PUBLIC_PORTAL_CACHE_KEY,
        JSON.stringify({ savedAt: Date.now(), payload }),
      );
    } catch {
      // Storage can be unavailable in privacy mode; the live API remains the source of truth.
    }
  }

  retryPortalLoad(): void {
    this.loadPortal(this.route.snapshot.queryParamMap.get('serviceId'));
  }

  selectCategory(categoryId: string): void {
    this.selectedCategoryId.set(categoryId);
    this.servicePage.set(1);
  }

  updateServiceSearch(value: string): void {
    this.serviceSearch.set(value);
    this.servicePage.set(1);
  }

  changeServicePage(page: number): void {
    if (page >= 1 && page <= this.servicePageCount()) {
      this.servicePage.set(page);
    }
  }

  ngAfterViewInit(): void {
    if (this.currentStep() === 3 && this.selectedService()) {
      this.loadAvailability();
    }
  }

  ngOnDestroy(): void {
    this.fp?.destroy();
  }

  selectService(serviceId: string): void {
    this.selectedServiceId.set(serviceId);
    this.selectedEmployeeId.set('ANY');
    this.selectedStartTime.set('');
    this.bookingError.set('');
  }

  selectEmployee(empId: string | 'ANY'): void {
    this.selectedEmployeeId.set(empId);
    this.selectedStartTime.set('');
    this.bookingError.set('');
  }

  goToStep(step: 1 | 2 | 3 | 4): void {
    this.bookingError.set('');
    if (step >= 2 && !this.selectedService()) return;
    if (step >= 4 && (!this.selectedDate() || !this.selectedStartTime())) return;
    this.currentStep.set(step);
    if (step === 3) {
      this.loadAvailability();
    }
  }

  onDateInputChange(dateStr: string): void {
    this.selectedDate.set(dateStr);
    this.selectedStartTime.set('');
    this.loadAvailability();
  }

  loadAvailability(): void {
    const srv = this.selectedService();
    if (!srv) return;
    this.availabilityService
      .getAvailableSlots({
        serviceId: srv.id,
        date: this.selectedDate(),
        employeeId: this.selectedEmployeeId(),
      })
      .subscribe({
        next: (res) => {
          this.availableSlots.set(res.slots);
          this.unavailableReason.set(res.unavailableReason ?? '');
          if (!res.slots.some((s) => s.startTime === this.selectedStartTime())) {
            this.selectedStartTime.set('');
          }
        },
        error: (err) => this.bookingError.set(extractApiError(err)),
      });
  }

  selectSlot(startTime: string): void {
    this.selectedStartTime.set(startTime);
    this.bookingError.set('');
  }

  submitBooking(): void {
    this.bookingError.set('');
    const srv = this.selectedService();
    if (!srv || !this.selectedDate() || !this.selectedStartTime()) {
      this.bookingError.set('Please select a service, date, and available time slot.');
      return;
    }

    const cust = this.loggedCustomer();
    if (!cust && this.bookingForm.invalid) {
      this.bookingForm.markAllAsTouched();
      this.bookingError.set('Please provide your name, valid email, and phone number.');
      return;
    }

    const raw = this.bookingForm.getRawValue();
    this.isSubmitting.set(true);
    this.appointmentService
      .createAppointment({
        customerId: cust?.id,
        newCustomerName: cust ? undefined : raw.fullName.trim(),
        newCustomerEmail: cust ? undefined : raw.email.trim().toLowerCase(),
        newCustomerPhone: cust ? undefined : raw.phone.trim(),
        serviceId: srv.id,
        employeeId: this.selectedEmployeeId(),
        date: this.selectedDate(),
        startTime: this.selectedStartTime(),
        notes: raw.notes,
      })
      .subscribe({
        next: (created) => {
          this.isSubmitting.set(false);
          this.confirmedAppointment.set(created);
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.bookingError.set(
            extractApiError(err, 'That slot could not be reserved. Please choose another time.'),
          );
          this.loadAvailability();
        },
      });
  }

  bookAnother(): void {
    this.confirmedAppointment.set(null);
    this.selectedServiceId.set('');
    this.selectedEmployeeId.set('ANY');
    this.selectedDate.set(getTodayIsoDate());
    this.selectedStartTime.set('');
    this.bookingForm.controls.notes.setValue('');
    this.currentStep.set(1);
  }

  getEmployeeName(employeeId: string): string {
    return this.employees().find((e) => e.id === employeeId)?.fullName ?? 'Specialist';
  }

  private initDatePicker(inputEl: HTMLInputElement): void {
    this.fp?.destroy();
    const maxDate = new Date();
    maxDate.setDate(maxDate.getDate() + this.settings().advanceBookingDaysLimit);

    const fpInstance = flatpickr(inputEl, {
      mode: 'single',
      dateFormat: 'Y-m-d',
      minDate: getTodayIsoDate(),
      maxDate,
      defaultDate: this.selectedDate(),
      static: true,
      onChange: (_dates, dateStr) => {
        if (dateStr) {
          this.onDateInputChange(dateStr);
        }
      },
    });
    this.fp = Array.isArray(fpInstance) ? fpInstance[0] : fpInstance;
  }
}
