import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { forkJoin, catchError, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Appointment,
  AuditLogEntry,
  BusinessSettings,
  Customer,
  Employee,
  NotificationLog,
  PaymentRecord,
  Review,
  SalonService,
  ServiceCategory,
  User,
} from '../models';

export interface SalonFlowStateSnapshot {
  users: User[];
  passwordsByEmail: Record<string, string>;
  categories: ServiceCategory[];
  services: SalonService[];
  employees: Employee[];
  customers: Customer[];
  appointments: Appointment[];
  payments: PaymentRecord[];
  reviews: Review[];
  notifications: NotificationLog[];
  auditLogs: AuditLogEntry[];
  settings: BusinessSettings;
}

const EMPTY_SETTINGS: BusinessSettings = {
  businessName: '',
  description: '',
  logoUrl: '',
  location: '',
  phone: '',
  email: '',
  currency: 'KES',
  openingTime: '08:00',
  closingTime: '18:00',
  workingDays: [],
  publicHolidays: [],
  bufferMinutes: 0,
  cancellationCutoffHours: 0,
  advanceBookingDaysLimit: 0,
  bookingMode: 'MANUAL_APPROVAL',
  acceptCash: false,
  acceptManualMpesa: false,
  acceptCard: false,
  mpesaPaybillOrTill: '',
};

@Injectable({
  providedIn: 'root',
})
export class SalonFlowStoreService {
  private readonly http = inject(HttpClient);
  private readonly stateSignal = signal<SalonFlowStateSnapshot>({
    users: [],
    passwordsByEmail: {},
    categories: [],
    services: [],
    employees: [],
    customers: [],
    appointments: [],
    payments: [],
    reviews: [],
    notifications: [],
    auditLogs: [],
    settings: EMPTY_SETTINGS,
  });

  readonly state = this.stateSignal.asReadonly();
  readonly users = computed(() => this.stateSignal().users);
  readonly categories = computed(() => this.stateSignal().categories);
  readonly services = computed(() => this.stateSignal().services);
  readonly employees = computed(() => this.stateSignal().employees);
  readonly customers = computed(() => this.stateSignal().customers);
  readonly appointments = computed(() => this.stateSignal().appointments);
  readonly payments = computed(() => this.stateSignal().payments);
  readonly reviews = computed(() => this.stateSignal().reviews);
  readonly notifications = computed(() => this.stateSignal().notifications);
  readonly auditLogs = computed(() => this.stateSignal().auditLogs);
  readonly settings = computed(() => this.stateSignal().settings);

  constructor() {
    this.refresh();
  }

  refresh(): void {
    forkJoin({
      categories: this.http.get<ServiceCategory[]>(`${environment.apiBaseUrl}/categories`).pipe(catchError(() => of([]))),
      services: this.http.get<SalonService[]>(`${environment.apiBaseUrl}/services`).pipe(catchError(() => of([]))),
      employees: this.http.get<Employee[]>(`${environment.apiBaseUrl}/employees`).pipe(catchError(() => of([]))),
      customers: this.http.get<Customer[]>(`${environment.apiBaseUrl}/customers`).pipe(catchError(() => of([]))),
      appointments: this.http.get<Appointment[]>(`${environment.apiBaseUrl}/appointments`).pipe(catchError(() => of([]))),
      payments: this.http.get<PaymentRecord[]>(`${environment.apiBaseUrl}/payments`).pipe(catchError(() => of([]))),
      reviews: this.http.get<Review[]>(`${environment.apiBaseUrl}/reviews`).pipe(catchError(() => of([]))),
      notifications: this.http.get<NotificationLog[]>(`${environment.apiBaseUrl}/notifications`).pipe(catchError(() => of([]))),
      auditLogs: this.http.get<AuditLogEntry[]>(`${environment.apiBaseUrl}/admin/audit-logs`).pipe(catchError(() => of([]))),
      settings: this.http.get<BusinessSettings>(`${environment.apiBaseUrl}/settings`).pipe(catchError(() => of(EMPTY_SETTINGS))),
    }).subscribe((snapshot) => {
      this.stateSignal.set({ users: [], passwordsByEmail: {}, ...snapshot });
    });
  }

  snapshot(): SalonFlowStateSnapshot {
    return this.stateSignal();
  }
}
