import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { BookingMode } from '../../../core/models';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { SettingsService } from '../../../core/services/settings.service';
import { WEEKDAY_NAMES } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-admin-settings',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './admin-settings.component.html',
})
export class AdminSettingsComponent implements OnInit {
  private readonly store = inject(SalonFlowStoreService);
  private readonly settingsService = inject(SettingsService);

  readonly weekdayNames = WEEKDAY_NAMES;
  readonly workingDays = signal<number[]>([]);
  readonly publicHolidays = signal<string[]>([]);
  readonly newHolidayDate = signal<string>('');
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly form = new FormGroup({
    businessName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    location: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    openingTime: new FormControl('08:30', { nonNullable: true }),
    closingTime: new FormControl('18:30', { nonNullable: true }),
    bufferMinutes: new FormControl(15, { nonNullable: true }),
    cancellationCutoffHours: new FormControl(6, { nonNullable: true }),
    advanceBookingDaysLimit: new FormControl(30, { nonNullable: true }),
    bookingMode: new FormControl<BookingMode>('MANUAL_APPROVAL', { nonNullable: true }),
    acceptCash: new FormControl(true, { nonNullable: true }),
    acceptManualMpesa: new FormControl(true, { nonNullable: true }),
    acceptCard: new FormControl(true, { nonNullable: true }),
    mpesaPaybillOrTill: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.hydrateFromStore();
  }

  toggleWorkingDay(dayIndex: number): void {
    const current = this.workingDays();
    this.workingDays.set(
      current.includes(dayIndex)
        ? current.filter((d) => d !== dayIndex)
        : [...current, dayIndex].sort((a, b) => a - b),
    );
  }

  addHoliday(): void {
    const date = this.newHolidayDate().trim();
    if (!date || this.publicHolidays().includes(date)) return;
    this.publicHolidays.set([...this.publicHolidays(), date].sort());
    this.newHolidayDate.set('');
  }

  removeHoliday(date: string): void {
    this.publicHolidays.set(this.publicHolidays().filter((d) => d !== date));
  }

  saveSettings(): void {
    this.noticeMsg.set('');
    this.errorMsg.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.settingsService
      .saveSettings({
        ...raw,
        logoUrl: this.store.settings().logoUrl,
        currency: 'KES',
        bufferMinutes: Math.max(0, Number(raw.bufferMinutes) || 0),
        cancellationCutoffHours: Math.max(0, Number(raw.cancellationCutoffHours) || 0),
        advanceBookingDaysLimit: Math.max(1, Number(raw.advanceBookingDaysLimit) || 30),
        workingDays: this.workingDays(),
        publicHolidays: this.publicHolidays(),
      })
      .subscribe({
        next: () => this.noticeMsg.set('Business settings saved and applied live.'),
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  private hydrateFromStore(): void {
    const s = this.store.settings();
    this.form.patchValue({
      businessName: s.businessName,
      description: s.description,
      location: s.location,
      phone: s.phone,
      email: s.email,
      openingTime: s.openingTime,
      closingTime: s.closingTime,
      bufferMinutes: s.bufferMinutes,
      cancellationCutoffHours: s.cancellationCutoffHours,
      advanceBookingDaysLimit: s.advanceBookingDaysLimit,
      bookingMode: s.bookingMode,
      acceptCash: s.acceptCash,
      acceptManualMpesa: s.acceptManualMpesa,
      acceptCard: s.acceptCard,
      mpesaPaybillOrTill: s.mpesaPaybillOrTill,
    });
    this.workingDays.set([...s.workingDays]);
    this.publicHolidays.set([...s.publicHolidays]);
  }
}
