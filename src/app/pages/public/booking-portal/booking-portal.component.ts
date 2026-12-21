import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  BusinessSettings,
  Customer,
  Employee,
  Review,
  SalonService,
  ServiceCategory,
} from '../../../core/models';
import { PublicPortalService } from '../../../core/services/public-portal.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  formatDuration,
  formatKes,
  WEEKDAY_NAMES,
} from '../../../core/utils/salon-format.utils';
import { PublicHeaderComponent } from '../../../layout/shell/public-header/public-header.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';

const EMPTY_SETTINGS: BusinessSettings = {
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

@Component({
  selector: 'app-booking-portal',
  imports: [CommonModule, RouterModule, PublicHeaderComponent, BadgeComponent],
  templateUrl: './booking-portal.component.html',
})
export class BookingPortalComponent implements OnInit {
  private readonly portalService = inject(PublicPortalService);

  readonly loading = signal<boolean>(true);
  readonly errorMsg = signal<string>('');
  readonly settings = signal<BusinessSettings>(EMPTY_SETTINGS);
  readonly categories = signal<ServiceCategory[]>([]);
  readonly activeServices = signal<SalonService[]>([]);
  readonly activeEmployees = signal<Employee[]>([]);
  readonly reviews = signal<Review[]>([]);
  readonly reviewCustomers = signal<Customer[]>([]);
  readonly selectedCategoryId = signal<string>('ALL');

  readonly filteredServices = computed(() => {
    const cat = this.selectedCategoryId();
    const list = this.activeServices();
    return cat === 'ALL' ? list : list.filter((s) => s.categoryId === cat);
  });

  readonly recentReviews = computed(() => {
    const customers = this.reviewCustomers();
    const services = this.activeServices();
    const employees = this.activeEmployees();
    return [...this.reviews()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6)
      .map((r) => ({
        ...r,
        customerName: customers.find((c) => c.id === r.customerId)?.fullName ?? 'Verified Client',
        serviceName: services.find((s) => s.id === r.serviceId)?.name ?? 'Salon Service',
        employeeName: employees.find((e) => e.id === r.employeeId)?.fullName ?? 'Specialist',
      }));
  });

  readonly openDaysLabel = computed(() => {
    const days = [...this.settings().workingDays].sort((a, b) => a - b);
    if (days.length === 0) return 'By appointment';
    return days.map((d) => WEEKDAY_NAMES[d].slice(0, 3)).join(', ');
  });

  readonly formatKes = formatKes;
  readonly formatDuration = formatDuration;

  ngOnInit(): void {
    this.portalService.getPortal().subscribe({
      next: (data) => {
        this.settings.set(data.settings);
        this.categories.set([...data.categories].sort((a, b) => a.sortOrder - b.sortOrder));
        this.activeServices.set(data.services.filter((s) => s.active));
        this.activeEmployees.set(data.employees.filter((e) => e.active));
        this.reviews.set(data.reviews);
        this.reviewCustomers.set(data.reviewCustomers);
        this.loading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(extractApiError(err, 'Unable to load salon portal.'));
        this.loading.set(false);
      },
    });
  }

  getCategoryName(categoryId: string): string {
    return this.categories().find((c) => c.id === categoryId)?.name ?? 'General';
  }

  getEmployeeRating(employeeId: string): { avg: string; count: number } {
    const list = this.reviews().filter((r) => r.employeeId === employeeId);
    if (list.length === 0) return { avg: 'New', count: 0 };
    const avg = list.reduce((sum, r) => sum + r.rating, 0) / list.length;
    return { avg: avg.toFixed(1), count: list.length };
  }

  getEmployeeServiceCount(employeeId: string): number {
    return this.activeServices().filter((s) =>
      s.assignedEmployeeIds.includes(employeeId),
    ).length;
  }
}
