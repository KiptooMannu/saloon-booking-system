import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  BookingMode,
  BusinessSettings,
  SUPPORTED_CURRENCIES,
} from '../../../core/models';
import { SettingsService } from '../../../core/services/settings.service';
import { OpenWaStatus, WhatsAppService } from '../../../core/services/whatsapp.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import {
  setActiveCurrency,
  setActiveDepositPercent,
  WEEKDAY_NAMES,
} from '../../../core/utils/salon-format.utils';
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
  private readonly settingsService = inject(SettingsService);
  private readonly whatsAppService = inject(WhatsAppService);

  readonly weekdayNames = WEEKDAY_NAMES;
  readonly currencies = SUPPORTED_CURRENCIES;
  readonly workingDays = signal<number[]>([1, 2, 3, 4, 5, 6]);
  readonly publicHolidays = signal<string[]>([]);
  readonly newHolidayDate = signal<string>('');
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');
  readonly isLoading = signal<boolean>(true);
  readonly isSaving = signal<boolean>(false);
  readonly openWaStatus = signal<OpenWaStatus | null>(null);
  readonly testingWhatsApp = signal<boolean>(false);
  readonly whatsAppNotice = signal<string>('');
  private logoUrl = '/images/logo/salonflow-logo.svg';

  readonly form = new FormGroup({
    businessName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    description: new FormControl('', { nonNullable: true }),
    location: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    currency: new FormControl('KES', { nonNullable: true }),
    depositPercent: new FormControl(50, { nonNullable: true }),
    paymentInstructions: new FormControl('', { nonNullable: true }),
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
    this.loadSettings();
    this.loadOpenWaStatus();
  }

  loadOpenWaStatus(): void {
    this.whatsAppService.getStatus().subscribe({
      next: (status) => this.openWaStatus.set(status),
      error: () => {},
    });
  }

  sendTestWhatsApp(): void {
    this.testingWhatsApp.set(true);
    this.whatsAppNotice.set('');
    const target = this.openWaStatus()?.adminPhone || '+254113897004';
    this.whatsAppService.sendTest(target).subscribe({
      next: (res) => {
        this.testingWhatsApp.set(false);
        this.whatsAppNotice.set(res.message);
      },
      error: (err) => {
        this.testingWhatsApp.set(false);
        this.whatsAppNotice.set(extractApiError(err, 'Could not reach OpenWA gateway.'));
      },
    });
  }

  loadSettings(): void {
    this.isLoading.set(true);
    this.errorMsg.set('');
    this.settingsService.getSettings().subscribe({
      next: (s) => {
        this.applySettings(s);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMsg.set(extractApiError(err, 'Unable to load business settings.'));
        this.isLoading.set(false);
      },
    });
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
    const depositPercent = Math.max(0, Math.min(100, Number(raw.depositPercent) || 50));
    this.isSaving.set(true);
    this.settingsService
      .saveSettings({
        ...raw,
        logoUrl: this.logoUrl,
        currency: raw.currency.toUpperCase(),
        depositPercent,
        paymentInstructions: raw.paymentInstructions.trim(),
        bufferMinutes: Math.max(0, Number(raw.bufferMinutes) || 0),
        cancellationCutoffHours: Math.max(0, Number(raw.cancellationCutoffHours) || 0),
        advanceBookingDaysLimit: Math.max(1, Number(raw.advanceBookingDaysLimit) || 30),
        workingDays: this.workingDays(),
        publicHolidays: this.publicHolidays(),
      })
      .subscribe({
        next: (saved) => {
          this.isSaving.set(false);
          this.applySettings(saved);
          this.noticeMsg.set(
            `Settings saved. Active currency: ${saved.currency} · Booking deposit: ${saved.depositPercent ?? 50}%.`,
          );
        },
        error: (err) => {
          this.isSaving.set(false);
          this.errorMsg.set(extractApiError(err, 'Could not save business settings.'));
        },
      });
  }

  private applySettings(s: BusinessSettings): void {
    this.logoUrl = s.logoUrl || '/images/logo/salonflow-logo.svg';
    setActiveCurrency(s.currency);
    setActiveDepositPercent(s.depositPercent ?? 50);
    this.form.patchValue({
      businessName: s.businessName,
      description: s.description,
      location: s.location,
      phone: s.phone,
      email: s.email,
      currency: s.currency || 'KES',
      depositPercent: s.depositPercent ?? 50,
      paymentInstructions: s.paymentInstructions ?? '',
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
