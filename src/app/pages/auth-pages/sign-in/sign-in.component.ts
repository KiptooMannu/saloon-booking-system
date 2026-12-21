import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { extractApiError } from '../../../core/utils/api-error.utils';
import { AuthPageLayoutComponent } from '../../../layout/shell/auth-page-layout/auth-page-layout.component';
import { AlertComponent } from '../../../shared/components/ui/alert/alert.component';
import { ButtonComponent } from '../../../shared/components/ui/button/button.component';
import { InputDirective } from '../../../shared/components/ui/input/input.directive';

@Component({
  selector: 'app-sign-in',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterModule,
    AuthPageLayoutComponent,
    ButtonComponent,
    InputDirective,
    AlertComponent,
  ],
  templateUrl: './sign-in.component.html',
})
export class SignInComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  showPassword = false;
  errorMessage = '';
  isSubmitting = false;

  readonly adminConfigured = signal<boolean>(true);
  readonly setupMode = signal<boolean>(false);

  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required],
    }),
  });

  readonly setupForm = new FormGroup({
    fullName: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(2)],
    }),
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(7)],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(8)],
    }),
  });

  ngOnInit(): void {
    this.authService.getBootstrapStatus().subscribe({
      next: (status) => {
        this.adminConfigured.set(status.adminConfigured);
        if (!status.adminConfigured) {
          this.setupMode.set(true);
        }
      },
      error: () => {
        this.adminConfigured.set(true);
      },
    });
  }

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  onSubmit(): void {
    this.errorMessage = '';
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    const { email, password } = this.form.getRawValue();
    this.authService.login({ email, password }).subscribe({
      next: (session) => {
        this.isSubmitting = false;
        this.router.navigate([this.authService.getDefaultRouteForRole(session.user.role)]);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = extractApiError(err, 'Sign in failed. Please try again.');
      },
    });
  }

  onSetupAdminSubmit(): void {
    this.errorMessage = '';
    if (this.setupForm.invalid) {
      this.setupForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.authService.setupInitialAdmin(this.setupForm.getRawValue()).subscribe({
      next: (session) => {
        this.isSubmitting = false;
        this.router.navigate([this.authService.getDefaultRouteForRole(session.user.role)]);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = extractApiError(err, 'Initial admin setup failed.');
      },
    });
  }
}
