import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Customer, Employee } from '../../../core/models';
import { AuthService } from '../../../core/services/auth.service';
import { CustomerService } from '../../../core/services/customer.service';
import { EmployeeService } from '../../../core/services/employee.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { PageBreadcrumbComponent } from '../../../shared/components/common/page-breadcrumb/page-breadcrumb.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-customer-profile',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    PageBreadcrumbComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './customer-profile.component.html',
})
export class CustomerProfileComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly customerService = inject(CustomerService);
  private readonly employeeService = inject(EmployeeService);

  readonly savedNotice = signal<string>('');
  readonly errorMsg = signal<string>('');
  readonly user = this.authService.currentUser;
  readonly employees = signal<Employee[]>([]);
  readonly customerRecord = signal<Customer | null>(null);

  readonly form = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl({ value: '', disabled: true }, { nonNullable: true }),
    preferredEmployeeId: new FormControl('', { nonNullable: true }),
    preferences: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    forkJoin({
      customer: this.customerService.getMyCustomerProfile(),
      employees: this.employeeService.getEmployees(true),
    }).subscribe({
      next: ({ customer, employees }) => {
        this.customerRecord.set(customer);
        this.employees.set(employees);
        this.form.patchValue({
          fullName: customer.fullName,
          phone: customer.phone,
          email: customer.email ?? '',
          preferredEmployeeId: customer.preferredEmployeeId ?? '',
          preferences: customer.preferences,
        });
      },
      error: (err) => this.errorMsg.set(extractApiError(err)),
    });
  }

  saveProfile(): void {
    this.savedNotice.set('');
    this.errorMsg.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const raw = this.form.getRawValue();
    this.authService
      .updateCurrentUserProfile({
        fullName: raw.fullName,
        phone: raw.phone,
        preferredEmployeeId: raw.preferredEmployeeId || undefined,
        preferences: raw.preferences,
      })
      .subscribe({
        next: () => {
          this.savedNotice.set('Your profile and preferences have been saved.');
        },
        error: (err) => this.errorMsg.set(extractApiError(err)),
      });
  }
}
