import { CommonModule } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Employee, TimeOffType, WorkingHourSlot } from '../../../core/models';
import { EmployeeService } from '../../../core/services/employee.service';
import { SalonFlowStoreService } from '../../../core/services/salon-flow-store.service';
import { WEEKDAY_NAMES } from '../../../core/utils/salon-format.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { BadgeComponent } from '../../../shared/components/ui/badge/badge.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-admin-employees',
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    BadgeComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './admin-employees.component.html',
})
export class AdminEmployeesComponent {
  private readonly store = inject(SalonFlowStoreService);
  private readonly employeeService = inject(EmployeeService);

  readonly employees = this.store.employees;
  readonly services = this.store.services;
  readonly appointments = this.store.appointments;

  readonly searchTerm = signal<string>('');
  readonly filteredEmployees = computed(() => {
    const q = this.searchTerm().trim().toLowerCase();
    if (!q) return this.employees();
    return this.employees().filter(
      (e) =>
        e.fullName.toLowerCase().includes(q) ||
        e.specialization.toLowerCase().includes(q) ||
        e.email.toLowerCase().includes(q),
    );
  });

  readonly isProfileModalOpen = signal<boolean>(false);
  readonly isScheduleModalOpen = signal<boolean>(false);
  readonly isLeaveModalOpen = signal<boolean>(false);
  readonly editingEmployee = signal<Employee | null>(null);
  readonly selectedServiceIds = signal<string[]>([]);
  readonly draftWorkingHours = signal<WorkingHourSlot[]>([]);

  readonly noticeMsg = signal<string>('');
  readonly errorMsg = signal<string>('');

  readonly profileForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    specialization: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    bio: new FormControl('', { nonNullable: true }),
    initialPassword: new FormControl('', { nonNullable: true }),
    active: new FormControl(true, { nonNullable: true }),
  });

  readonly leaveForm = new FormGroup({
    startDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    endDate: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    startTime: new FormControl('', { nonNullable: true }),
    endTime: new FormControl('', { nonNullable: true }),
    type: new FormControl<TimeOffType>('LEAVE', { nonNullable: true }),
    reason: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  readonly weekdayNames = WEEKDAY_NAMES;

  getServiceNames(serviceIds: string[]): string {
    if (serviceIds.length === 0) return 'None assigned';
    return serviceIds
      .map((id) => this.services().find((s) => s.id === id)?.name)
      .filter(Boolean)
      .join(', ');
  }

  getAppointmentCount(employeeId: string): number {
    return this.appointments().filter((a) => a.employeeId === employeeId).length;
  }

  openCreateModal(): void {
    this.errorMsg.set('');
    this.editingEmployee.set(null);
    this.selectedServiceIds.set([]);
    this.profileForm.reset({
      fullName: '',
      email: '',
      phone: '+254 7',
      specialization: '',
      bio: '',
      initialPassword: '',
      active: true,
    });
    this.isProfileModalOpen.set(true);
  }

  openEditModal(emp: Employee): void {
    this.errorMsg.set('');
    this.editingEmployee.set(emp);
    this.selectedServiceIds.set([...emp.serviceIds]);
    this.profileForm.reset({
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone,
      specialization: emp.specialization,
      bio: emp.bio,
      initialPassword: '',
      active: emp.active,
    });
    this.isProfileModalOpen.set(true);
  }

  toggleService(serviceId: string): void {
    const current = this.selectedServiceIds();
    this.selectedServiceIds.set(
      current.includes(serviceId)
        ? current.filter((id) => id !== serviceId)
        : [...current, serviceId],
    );
  }

  saveProfile(): void {
    this.errorMsg.set('');
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    const raw = this.profileForm.getRawValue();
    this.employeeService
      .saveEmployee({
        id: this.editingEmployee()?.id,
        fullName: raw.fullName,
        email: raw.email,
        phone: raw.phone,
        specialization: raw.specialization,
        bio: raw.bio,
        active: raw.active,
        serviceIds: this.selectedServiceIds(),
        initialPassword: raw.initialPassword,
      })
      .subscribe({
        next: (saved) => {
          this.isProfileModalOpen.set(false);
          this.noticeMsg.set(`Saved specialist profile for ${saved.fullName}.`);
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  openScheduleModal(emp: Employee): void {
    this.editingEmployee.set(emp);
    this.draftWorkingHours.set(emp.workingHours.map((w) => ({ ...w })));
    this.isScheduleModalOpen.set(true);
  }

  saveWorkingHours(): void {
    const emp = this.editingEmployee();
    if (!emp) return;
    this.employeeService.updateWorkingHours(emp.id, this.draftWorkingHours()).subscribe({
      next: () => {
        this.isScheduleModalOpen.set(false);
        this.noticeMsg.set(`Updated working hours and breaks for ${emp.fullName}.`);
      },
      error: (err: Error) => this.errorMsg.set(err.message),
    });
  }

  openLeaveModal(emp: Employee): void {
    this.editingEmployee.set(emp);
    this.leaveForm.reset({
      startDate: '',
      endDate: '',
      startTime: '',
      endTime: '',
      type: 'LEAVE',
      reason: '',
    });
    this.isLeaveModalOpen.set(true);
  }

  addLeavePeriod(): void {
    const emp = this.editingEmployee();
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
          const refreshed = this.employees().find((e) => e.id === emp.id) ?? null;
          this.editingEmployee.set(refreshed);
          this.leaveForm.reset({ type: 'LEAVE' });
          this.noticeMsg.set(`Added unavailable period for ${emp.fullName}.`);
        },
        error: (err: Error) => this.errorMsg.set(err.message),
      });
  }

  removeLeavePeriod(timeOffId: string): void {
    const emp = this.editingEmployee();
    if (!emp) return;
    this.employeeService.removeTimeOff(emp.id, timeOffId);
    const refreshed = this.employees().find((e) => e.id === emp.id) ?? null;
    this.editingEmployee.set(refreshed);
  }
}
