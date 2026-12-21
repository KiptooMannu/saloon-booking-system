import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { TimeOffType, WorkingHourSlot } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { WEEKDAY_NAMES } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-employee-availability',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  template: `
    <app-page-breadcrumb pageTitle="My Availability & Time Off" />

    @if (noticeMsg()) {
      <div class="mb-5">
        <app-alert variant="success" title="Saved" [message]="noticeMsg()" />
      </div>
    }
    @if (errorMsg()) {
      <div class="mb-5">
        <app-alert variant="error" title="Error" [message]="errorMsg()" />
      </div>
    }

    <div class="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <div class="rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-7 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Weekly Working Hours</h2>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Your working shifts and break windows control available online booking slots.
        </p>

        <div class="mt-4 space-y-2.5">
          @for (slot of draftHours(); track slot.dayOfWeek) {
            <div class="grid grid-cols-1 gap-2 rounded-xl border border-gray-200 p-3 sm:grid-cols-12 sm:items-center dark:border-gray-800">
              <label class="flex items-center gap-2 sm:col-span-3 text-sm font-medium text-gray-800 dark:text-white">
                <input type="checkbox" [(ngModel)]="slot.isWorking" class="size-4 rounded border-gray-300 text-brand-500" />
                <span>{{ weekdayNames[slot.dayOfWeek] }}</span>
              </label>

              @if (slot.isWorking) {
                <div class="flex items-center gap-1.5 sm:col-span-4 text-xs">
                  <input type="time" [(ngModel)]="slot.startTime" class="rounded border border-gray-300 px-2 py-1 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                  <span>-</span>
                  <input type="time" [(ngModel)]="slot.endTime" class="rounded border border-gray-300 px-2 py-1 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                </div>
                <div class="flex items-center gap-1.5 sm:col-span-5 text-xs">
                  <span class="text-gray-400">Break:</span>
                  <input type="time" [(ngModel)]="slot.breakStart" class="rounded border border-gray-300 px-2 py-1 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                  <span>-</span>
                  <input type="time" [(ngModel)]="slot.breakEnd" class="rounded border border-gray-300 px-2 py-1 dark:border-gray-700 dark:bg-gray-950 dark:text-white" />
                </div>
              } @else {
                <div class="sm:col-span-9 text-xs text-gray-400">Not working</div>
              }
            </div>
          }
        </div>

        <div class="mt-5 flex justify-end">
          <button app-button type="button" (click)="saveHours()">Save Working Hours</button>
        </div>
      </div>

      <div class="rounded-2xl border border-gray-200 bg-white p-6 xl:col-span-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Leave &amp; Unavailable Blocks</h2>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Block out leave days or unavailable hours.
        </p>

        <div class="mt-4 space-y-2">
          @for (item of employeeProfile()?.timeOff || []; track item.id) {
            <div class="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2.5 text-xs dark:border-gray-800">
              <div>
                <p class="font-semibold text-gray-800 dark:text-white">
                  {{ item.startDate }} to {{ item.endDate }}
                  @if (item.startTime && item.endTime) {
                    <span>({{ item.startTime }} - {{ item.endTime }})</span>
                  }
                </p>
                <p class="text-gray-500 dark:text-gray-400">{{ item.type }} · {{ item.reason }}</p>
              </div>
              <button type="button" (click)="removeBlock(item.id)" class="text-error-500 hover:underline">
                Remove
              </button>
            </div>
          } @empty {
            <p class="text-xs text-gray-500 dark:text-gray-400">No unavailable periods set.</p>
          }
        </div>

        <form [formGroup]="leaveForm" (ngSubmit)="addBlock()" class="mt-5 space-y-3 border-t border-gray-100 pt-4 dark:border-gray-800">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Start Date</label>
              <input app-input type="date" formControlName="startDate" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">End Date</label>
              <input app-input type="date" formControlName="endDate" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">From (optional)</label>
              <input app-input type="time" formControlName="startTime" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">To (optional)</label>
              <input app-input type="time" formControlName="endTime" />
            </div>
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-gray-700 dark:text-gray-300">Reason</label>
            <input app-input type="text" formControlName="reason" placeholder="Personal leave or training..." />
          </div>
          <button app-button type="submit" className="w-full">Add Unavailable Block</button>
        </form>
      </div>
    </div>
  `,
})
export class EmployeeAvailabilityComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly authService = inject(AuthService);
  private readonly employeeService = inject(EmployeeService);

  readonly weekdayNames = WEEKDAY_NAMES;
  readonly draftHours = signal<WorkingHourSlot[]>([]);
  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly employeeProfile = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return null;
    return this.store.employees().find((e) => e.userId === user.id) ?? null;
  });

  readonly leaveForm = new FormGroup({
    startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl('', { nonNullable: true }),
    endTime: new FormControl('', { nonNullable: true }),
    type: new FormControl<TimeOffType>('LEAVE', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    effect(() => {
      const emp = this.employeeProfile();
      if (emp) {
        this.draftHours.set(emp.workingHours.map((w) => ({ ...w })));
      }
    });
  }

  saveHours(): void {
    const emp = this.employeeProfile();
    if (!emp) return;
    this.employeeService.updateWorkingHours(emp.id, this.draftHours()).subscribe({
      next: () => this.noticeMsg.set('Your weekly availability has been updated.'),
      error: (err: Error) => this.errorMsg.set(err.message),
    });
  }

  addBlock(): void {
    const emp = this.employeeProfile();
    if (!emp || this.leaveForm.invalid) {
      this.leaveForm.markAllAsTouched();
      return;
    }
    const raw = this.leaveForm.getRawValue();
    this.employeeService
      .addTimeOff(emp.id, {
        startDate: raw.startDate,
        endDate: raw.endDate,
        startTime: raw.startTime || undefined,
        endTime: raw.endTime || undefined,
        type: raw.type,
        reason: raw.reason,
      })
      .subscribe({
        next: () => {
          this.leaveForm.reset({ type: 'LEAVE' });
          this.noticeMsg.set('Unavailable block added to your schedule.');
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  removeBlock(timeOffId: string): void {
    const emp = this.employeeProfile();
    if (!emp) return;
    this.employeeService.removeTimeOff(emp.id, timeOffId);
  }
}
